-- Backlog taak 35 (9 december 2026): toeslagen verdwijnen niet meer stil bij een blijvende prijs.
-- Bewijs: in private.field_log staan sinds 19 november 7 plekken waar een nieuwe parser alle toeslagen wiste terwijl de
-- prijs bleef staan (o.a. camperplaats-hunebed-highway-emmen, it-lege-midden-goengahuizen, de-bosgraaf-lieren en
-- camping-de-wijde-blik-garderen op 9 december). De regel van 3 december hield de toeslagen alleen vast als de prijs zelf
-- een voorstel om te wissen werd; noemde de site de prijs nog wel, dan gingen de toeslagen stil weg.
-- Nu: vindt een lezing nog een prijs (of blijft de prijs staan) maar geen enkele toeslag meer, dan blijven de toeslagen
-- en wordt het wissen een voorstel in de Triage Inbox (bron 'pipeline', nieuw = leeg). Noemt de site later weer
-- toeslagen, dan vervalt dat voorstel. Goedkeuren wist de toeslagen en zet ze op slot (admin_mark_beheer).
-- Een gedeeltelijke wijziging (andere of minder toeslagen) blijft gewoon doorgaan en staat in private.field_log.
-- Achterwaarts compatibel: alleen functies; geen tabel of kolom verandert. Basis: apply_scrape en
-- private.apply_queue_row uit 20261203100000_kernfeit_niet_stil_wissen (gelijk aan live op 9 december 11:30 UTC).

CREATE OR REPLACE FUNCTION public.apply_scrape(p_id uuid, p_data jsonb, p_error text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  p public.places;
  r public.places;
  prev jsonb;
  patch jsonb := '{}'::jsonb;
  applied jsonb := '[]'::jsonb;
  n_found int := 0;
  -- Alleen deze velden maken een controledatum: zonder prijs, vertrek of seizoen is de plek niet 'gecontroleerd'
  n_core int := 0;
  core text[] := array['price_eur','departure','checkout_until','season','open_all_year'];
  f text;
  old jsonb;
  keep_departure boolean := false;
  -- Kernfeiten naast het vertrek die een lezing niet stil mag wissen (opruimronde 3 december 2026)
  keep_core text[] := array['price_eur','season','open_all_year'];
  kept_price boolean := false;
  fields text[] := array['price_eur','tourist_tax_included','power','water','dump_station','toilet','shower','wifi','dogs',
                         'capacity','max_length_m','max_stay_nights','open_all_year','season','reservation','phone','email','street','postcode',
                         'description','image_url','departure','checkout_until','checkin_from','checkin_until','access_hours','access_24h','times_note','price_extras',
                         'reservation_rule'];
  priority text[] := array['price_extras','price_eur','open_all_year','season','departure','checkout_until','checkin_from','access_hours','times_note'];
  keep text[] := array['price_extras','price_eur','open_all_year','season','departure','checkout_until','checkin_from','times_note'];
begin
  if p_error is not null then
    update private.scrape_queue set last_error = left(p_error, 500) where place_id = p_id;
    if (select attempts from private.scrape_queue where place_id = p_id) >= 3 then
      update private.scrape_queue set done_at = now() where place_id = p_id;
      update public.places
         set last_scraped_at = now(),
             sources = coalesce(sources, '{}'::jsonb) || jsonb_build_object('website_error', jsonb_build_object('at', now(), 'error', left(p_error, 200)))
       where id = p_id;
    end if;
    return;
  end if;

  select * into p from public.places where id = p_id for update;
  if not found then return; end if;
  prev := coalesce(p.sources->'website_fields', '[]'::jsonb);
  keep_departure := p.departure is not null and not (p_data ? 'departure') and not coalesce(p.sources->'beheer' ? 'departure', false);
  -- Een vertrekregel verdwijnt nooit stil: het wissen wordt een voorstel voor Beheer (bron 'pipeline', nieuw = leeg)
  if keep_departure and prev ? 'departure' and not (p_data ? '_pages_failed') and not exists (select 1 from public.updates_queue q
                                     where q.place_id = p.id and q.field_changed = 'departure' and q.source = 'pipeline'
                                       and q.status = 'pending' and q.new_value = 'null'::jsonb) then
    insert into public.updates_queue (place_id, field_changed, old_value, new_value, source)
    values (p.id, 'departure', to_jsonb(p.departure), 'null'::jsonb, 'pipeline');
  end if;

  foreach f in array fields loop
    if p.sources->'beheer' ? f then
      -- R61: beheer gaat voor. Zegt de site iets anders bij een kernfeit, dan wordt dat een voorstel in de inbox in
      -- plaats van een stille overschrijving (één open voorstel per plek, veld en waarde).
      if f = any(core || array['times_note']) and p_data ? f and p_data->f is distinct from to_jsonb(p)->f
         and p_data->f is distinct from 'null'::jsonb
         and not exists (select 1 from public.updates_queue q
                          where q.place_id = p.id and q.field_changed = f and q.source = 'pipeline'
                            and q.status = 'pending' and q.new_value = p_data->f) then
        insert into public.updates_queue (place_id, field_changed, old_value, new_value, source)
        values (p.id, f, to_jsonb(p)->f, p_data->f, 'pipeline');
      end if;
      continue;
    end if;
    old := to_jsonb(p)->f;
    -- Nieuw (herlezing 20 november 2026): zegt deze lezing niets over het vertrek terwijl de plek een vertrekregel heeft,
    -- dan blijven regel, tijd en bronzin staan; ook een notitie "Twee vertrektijden" vervangt de bronzin niet
    if keep_departure and f = any (array['departure', 'checkout_until', 'times_note']) then
      if prev ? f then applied := applied || to_jsonb(f); end if;
      continue;
    end if;
    if p_data ? f then
      if f = any(priority) or old is null or old = 'null'::jsonb or prev ? f then
        patch := patch || jsonb_build_object(f, p_data->f);
        applied := applied || to_jsonb(f);
      end if;
      n_found := n_found + 1;
      if f = any(core) then n_core := n_core + 1; end if;
    elsif prev ? f and not (p_data ? '_pages_failed')
          and (not (f = any(keep)) or (p_data ? '_parser' and p_data->>'_parser' is distinct from p.sources->>'website_parser')) then
      if f = any(keep_core) and old is not null and old <> 'null'::jsonb then
        -- Nieuw: prijs, seizoen en open hele jaar blijven staan (met hun bron); het wissen wordt een voorstel in de
        -- Triage Inbox (bron 'pipeline', nieuw = leeg), zoals sinds 20 november al voor de vertrekregel
        applied := applied || to_jsonb(f);
        if f = 'price_eur' then kept_price := true; end if;
        if not exists (select 1 from public.updates_queue q
                        where q.place_id = p.id and q.field_changed = f and q.source = 'pipeline'
                          and q.status = 'pending' and q.new_value = 'null'::jsonb) then
          insert into public.updates_queue (place_id, field_changed, old_value, new_value, source)
          values (p.id, f, old, 'null'::jsonb, 'pipeline');
        end if;
      elsif f = 'price_extras' and kept_price then
        -- Blijft de prijs staan, dan ook de toeslagen erbij (prijzen altijd met alle toeslagen)
        applied := applied || to_jsonb(f);
      elsif f = 'price_extras' and old is not null and old not in ('null'::jsonb, '[]'::jsonb)
            and coalesce(patch->'price_eur', to_jsonb(p.price_eur), 'null'::jsonb) <> 'null'::jsonb then
        -- Nieuw (9 december 2026): noemt de site nog een prijs maar geen enkele toeslag meer, dan blijven de toeslagen
        -- staan en wordt het wissen een voorstel in de Triage Inbox (één open voorstel per plek)
        applied := applied || to_jsonb(f);
        if not exists (select 1 from public.updates_queue q
                        where q.place_id = p.id and q.field_changed = f and q.source = 'pipeline'
                          and q.status = 'pending' and q.new_value = 'null'::jsonb) then
          insert into public.updates_queue (place_id, field_changed, old_value, new_value, source)
          values (p.id, f, old, 'null'::jsonb, 'pipeline');
        end if;
      else
        patch := patch || jsonb_build_object(f, null);
      end if;
    elsif prev ? f then
      applied := applied || to_jsonb(f);
    end if;
  end loop;
  if patch ? 'departure' and patch->>'departure' is distinct from 'vast' and not coalesce(p.sources->'beheer' ? 'checkout_until', false) then
    patch := patch || jsonb_build_object('checkout_until', null);
  end if;

  if patch ? 'price_eur' then patch := patch || jsonb_build_object('price_note', p_data->'price_note'); end if;
  if patch ? 'description' then
    patch := patch || jsonb_build_object('description_source', case when patch->>'description' is null then null else 'website' end);
  end if;
  if patch ? 'image_url' then
    patch := patch || jsonb_build_object('image_credit', case when patch->>'image_url' is null then null else coalesce(p_data->>'image_credit', p.website) end);
  end if;

  -- Nieuw: noemt de site weer een waarde, dan is een open voorstel van de pipeline om dat veld te wissen achterhaald
  -- (anders zou goedkeuren later de nieuwe waarde wissen). Ook voor de vertrekregel uit 20261120400000.
  update public.updates_queue q set status = 'rejected', decided_at = now()
   where q.place_id = p.id and q.source = 'pipeline' and q.status = 'pending' and q.new_value = 'null'::jsonb
     and q.field_changed = any (array['price_eur', 'season', 'open_all_year', 'departure', 'price_extras'])
     and p_data ? q.field_changed and p_data->q.field_changed is distinct from 'null'::jsonb;

  -- R62: elke wijziging van een kernfeit in het veldlog, met oude en nieuwe waarde en de parser
  insert into private.field_log (place_id, field, old_value, new_value, parser)
  select p.id, e.key, to_jsonb(p)->e.key, e.value, p_data->>'_parser'
    from jsonb_each(patch) e
   where e.key = any(core || array['times_note', 'price_extras'])
     and e.value is distinct from coalesce(to_jsonb(p)->e.key, 'null'::jsonb);

  r := jsonb_populate_record(p, patch);
  update public.places t set
    price_eur = r.price_eur, price_note = r.price_note, tourist_tax_included = r.tourist_tax_included,
    power = r.power, water = r.water, dump_station = r.dump_station, toilet = r.toilet, shower = r.shower,
    wifi = r.wifi, dogs = r.dogs, capacity = r.capacity, max_length_m = r.max_length_m, max_stay_nights = r.max_stay_nights,
    open_all_year = r.open_all_year, season = r.season, reservation = r.reservation,
    phone = r.phone, email = r.email, street = r.street, postcode = r.postcode,
    description = r.description, description_source = r.description_source,
    image_url = r.image_url, image_credit = r.image_credit,
    departure = r.departure, checkout_until = r.checkout_until, checkin_from = r.checkin_from, checkin_until = r.checkin_until,
    reservation_rule = r.reservation_rule,
    access_hours = r.access_hours, access_24h = r.access_24h, times_note = r.times_note, price_extras = r.price_extras,
    photos = case when p_data ? 'photos' then p_data->'photos' when prev ? 'image_url' and not (p_data ? 'image_url') and not (p_data ? '_pages_failed') then '[]'::jsonb else t.photos end,
    sources = (coalesce(t.sources, '{}'::jsonb) - 'website_error') || jsonb_build_object('website', now(), 'website_fields', applied)
              || case when p_data ? '_parser' then jsonb_build_object('website_parser', p_data->>'_parser') else '{}'::jsonb end,
    last_scraped_at = now(),
    verified_at = case when n_core > 0 then now() else t.verified_at end
  where t.id = p_id;
  update private.scrape_queue set done_at = now(), last_error = null where place_id = p_id;
end $function$;

CREATE OR REPLACE FUNCTION private.apply_queue_row(u public.updates_queue)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare rec public.places;
begin
  if u.field_changed = 'verified_at' then
    -- Bevestiging van een eigenaar: alleen de controledatum, geen merkteken van beheer
    update public.places set verified_at = now() where id = u.place_id;
    update public.owner_replies set outcome = 'verified' where id = u.owner_reply_id;
  else
    -- Nieuw (9 december 2026): ook price_extras, voor het voorstel van apply_scrape om alle toeslagen te wissen.
    -- Bewust niet in private.queue_fields(): inzendingen en de AI-lezer kunnen geen toeslagen voorstellen.
    if not (u.field_changed = any (private.queue_fields() || array['price_extras'])) then
      raise exception 'Veld % kan niet via de inbox worden aangepast', u.field_changed;
    end if;
    rec := jsonb_populate_record(null::public.places, jsonb_build_object(u.field_changed, u.new_value));
    execute format('update public.places set %1$I = ($1).%1$I where id = $2', u.field_changed) using rec, u.place_id;
    perform public.admin_mark_beheer(u.place_id, array[u.field_changed]);
    -- Nieuw (3 december 2026): prijs gewist via de inbox, dan ook de bronzin en de toeslagen van die prijs
    if u.field_changed = 'price_eur' and u.new_value = 'null'::jsonb then
      update public.places set price_note = null, price_extras = null where id = u.place_id;
      -- Ook de toeslagen op slot, anders zet een volgende lezing toeslagen zonder prijs terug
      perform public.admin_mark_beheer(u.place_id, array['price_extras']);
    end if;
  end if;
  update public.updates_queue set status = 'approved', decided_by = auth.uid(), decided_at = now() where id = u.id;
  insert into public.audit_log (actor, actor_email, action, entity, entity_id, details)
  values (auth.uid(), (select email from auth.users where id = auth.uid()), 'update_accepted', 'places', u.place_id::text,
          jsonb_build_object('veld', u.field_changed, 'was', u.old_value, 'nieuw', u.new_value, 'update', u.id,
                             'bron', u.source, 'ai_score', u.ai_score));
end $function$;
