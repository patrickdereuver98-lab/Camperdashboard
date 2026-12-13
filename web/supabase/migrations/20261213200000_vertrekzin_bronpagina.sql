-- Backlog 95 (13 december 2026): bij een vertrekregel de pagina van de bronzin bewaren, zodat een volgende lezing
-- die pagina gericht opnieuw haalt.
--
-- Aanleiding: sinds 82 (20261212120000) maakt een lezing zonder de oude bronzin geen wis-voorstel meer, maar zet
-- `sources.vertrekzin_niet_gelezen`. Keerzijde: heeft de site de zin echt weggehaald, dan blijft de oude regel staan
-- zonder voorstel (De Akker, herlees-portie 4). Op 13 december (SQL): 2 gepubliceerde plekken met de vlag, 1.784 met
-- een vertrekregel, 2 met "(bron: https://…)" in de notitie en 0 met een bewaarde bronpagina.
--
-- Wat verandert:
--   1. De pipeline (vertrekzin.ts en index.ts, uitrol door de orchestrator) zet `_vertrekzin_url` in de lezing: het
--      adres van de gelezen pagina waar een citaat uit de notitie op staat.
--   2. apply_scrape bewaart dat als `sources.vertrekzin_bron` = {url, notitie (eerste 120 tekens), at}, maar alleen als
--      de bewaarde notitie gelijk is aan die van deze lezing. Een notitie onder beheer of een regel die bleef staan
--      krijgt dus alleen een adres als de lezing letterlijk dezelfde zin las; verandert de notitie later, dan klopt
--      `notitie` niet meer en negeert de pipeline het. Een adres langer dan 500 tekens wordt niet bewaard.
--   3. Mist een latere lezing de zin, dan haalt de pipeline die pagina gericht op. Gelezen: geen vlag (staat de zin er
--      niet meer, dan het wis-voorstel zoals voor 82; vindt de nieuwe uitlezing de regel weer, dan geen voorstel).
--      Niet te halen: de vlag zoals bij 82.
--
-- Achterwaarts verenigbaar: zonder `_vertrekzin_url` (de pipeline van nu) werkt apply_scrape precies zoals voorheen.
-- Alleen een sleutel in `sources` erbij; geen kolom, geen andere velden, niets naar concept. Geen data gewijzigd.
--
-- apply_scrape uit 20261212120000 (gelijk aan live op 13 december 20:20 UTC, vergeleken met pg_get_functiondef), met
-- één wijziging (gemarkeerd 95). Rechten blijven (create or replace).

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
  -- Een vertrekregel verdwijnt nooit stil: het wissen wordt een voorstel voor Beheer (bron 'pipeline', nieuw = leeg).
  -- 82: niet als deze lezing de oude bronzin nergens las (`_vertrekzin_niet_gelezen`): dan is er geen tegenbewijs.
  if keep_departure and prev ? 'departure' and not (p_data ? '_pages_failed')
     and not (p_data ? '_vertrekzin_niet_gelezen') and not exists (select 1 from public.updates_queue q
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
      elsif (f = 'price_extras' and old is not null and old not in ('null'::jsonb, '[]'::jsonb)
             and not (p.price_eur is not null and patch ? 'price_eur' and patch->'price_eur' = 'null'::jsonb))
            or (f = 'times_note' and old is not null and old <> 'null'::jsonb
                and not (p.departure is not null and patch ? 'departure' and patch->'departure' is distinct from to_jsonb(p.departure))) then
        -- 9 december 2026: noemt de site nog een prijs maar geen enkele toeslag meer, dan blijven de toeslagen staan en
        -- wordt het wissen een voorstel in de Triage Inbox (één open voorstel per plek).
        -- Nieuw (11 december 2026, taak 56): ook zonder prijs, en ook voor de tijdnotitie. Alleen als de lezing een
        -- bestaande prijs zelf wist, gaan de toeslagen mee. Verandert de lezing een bestaande vertrekregel, dan gaat de
        -- oude notitie mee weg (zoals voorheen): die is vaak de bronzin van de oude regel en zou de nieuwe tegenspreken.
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

  -- Noemt de site weer een waarde, dan is een open voorstel van de pipeline om dat veld te wissen achterhaald
  -- (anders zou goedkeuren later de nieuwe waarde wissen). Ook voor de vertrekregel uit 20261120500000 en, nieuw op
  -- 11 december 2026, de tijdnotitie.
  update public.updates_queue q set status = 'rejected', decided_at = now()
   where q.place_id = p.id and q.source = 'pipeline' and q.status = 'pending' and q.new_value = 'null'::jsonb
     and q.field_changed = any (array['price_eur', 'season', 'open_all_year', 'departure', 'price_extras', 'times_note'])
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
    sources = (coalesce(t.sources, '{}'::jsonb) - 'website_error'
               -- 82: tijdstip van de laatste lezing die de bronzin van de vertrekregel niet las; weg na een lezing die dat
               -- wel deed of een vertrekregel vond, en blijft staan bij een haperende lezing
               - case when p_data ? '_pages_failed' then '' else 'vertrekzin_niet_gelezen' end)
              || jsonb_build_object('website', now(), 'website_fields', applied)
              || case when p_data ? '_parser' then jsonb_build_object('website_parser', p_data->>'_parser') else '{}'::jsonb end
              || case when keep_departure and p_data ? '_vertrekzin_niet_gelezen' and not (p_data ? '_pages_failed')
                      then jsonb_build_object('vertrekzin_niet_gelezen', now()) else '{}'::jsonb end
              -- 95: de pagina met de bronzin van de vertrekregel, met het begin van de notitie waar hij bij hoort (de
              -- pipeline gebruikt het adres alleen zolang de notitie zo begint). Alleen als de bewaarde notitie gelijk is
              -- aan die van deze lezing (bij een notitie onder beheer of een regel die bleef staan dus alleen als de
              -- lezing letterlijk dezelfde notitie leverde). Een adres langer dan 500 tekens niet (afkappen maakt het kapot)
              || case when p_data->>'_vertrekzin_url' ~ '^https?://' and length(p_data->>'_vertrekzin_url') <= 500
                        and r.times_note is not null and r.times_note = p_data->>'times_note'
                      then jsonb_build_object('vertrekzin_bron', jsonb_build_object(
                             'url', p_data->>'_vertrekzin_url', 'notitie', left(r.times_note, 120), 'at', now()))
                      else '{}'::jsonb end,
    last_scraped_at = now(),
    verified_at = case when n_core > 0 then now() else t.verified_at end
  where t.id = p_id;
  update private.scrape_queue set done_at = now(), last_error = null where place_id = p_id;
end $function$;
