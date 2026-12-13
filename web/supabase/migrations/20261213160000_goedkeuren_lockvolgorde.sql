-- Backlog 91 (13 december 2026): public.admin_apply_update lockt in dezelfde volgorde als public.apply_scrape.
-- Probleem: admin_apply_update lockte eerst de rij in updates_queue (select ... for update) en daarna de plek in
-- places; apply_scrape (de lezer) en admin_take_submission locken eerst de plek en raken daarna updates_queue (een
-- achterhaald wis-voorstel op 'rejected'). Keurt beheer een voorstel goed op het moment dat de lezer dezelfde plek
-- verwerkt, dan wacht ieder op de ander: Postgres breekt dat af met een deadlock en één van beide mislukt.
-- Gemeten vóór de wijziging (13 december 16.30 uur UTC): pg_stat_database.deadlocks = 0 sinds 2 oktober 2026 en geen
-- regel met "deadlock" in de Postgres-logs van de laatste 24 uur. Het is dus nooit gebeurd; met 652 wachtende
-- voorstellen die Patrick gaat doorlopen terwijl de lezer draait, zetten we het nu recht.
-- Nieuwe volgorde: 1) de voorstelrij lezen zonder lock (alleen place_id en de groep zijn nodig, die veranderen niet),
-- 2) de plek locken, 3) alle rijen van de groep locken in vaste volgorde (order by id), 4) status opnieuw
-- controleren (een andere sessie kan het voorstel intussen hebben afgehandeld of de plek verwijderd), 5) toepassen
-- zoals voorheen.
-- Achterwaarts compatibel: alleen deze functie; zelfde handtekening, rechten, foutmeldingen en uitkomst. Geen tabel,
-- kolom of data verandert; publicatiestatus van plekken verandert niet door deze migratie.
-- Basis: admin_apply_update uit 20261212060000 (gelijk aan live op 13 december 16.30 uur UTC).

create or replace function public.admin_apply_update(p_id uuid) returns jsonb
 language plpgsql security definer set search_path to ''
as $$
declare
  u public.updates_queue;
  g public.updates_queue;
  v_ids uuid[];
  v_departure boolean := false;
  v_owner boolean := true;
  v_subs uuid[] := '{}';
  s uuid;
  v_before public.places;
begin
  if not public.has_admin_role() then raise exception 'Geen toegang' using errcode = '42501'; end if;
  -- Backlog 91: eerst zonder lock lezen, zodat de plek als eerste gelockt wordt (zoals apply_scrape)
  select * into u from public.updates_queue where id = p_id;
  if not found then raise exception 'Onbekende update'; end if;
  if u.status <> 'pending' then raise exception 'Deze update is al afgehandeld'; end if;

  -- Backlog 75: de controle van vóór de goedkeuring, om terug te zetten als regel en tijd gelijk blijven
  select * into v_before from public.places where id = u.place_id for update;

  -- Backlog 91: daarna de voorstelrijen van de groep, in vaste volgorde, en dan de status opnieuw
  v_ids := coalesce(private.queue_group(u), array[u.id]);
  perform 1 from public.updates_queue where id = any (v_ids || u.id) order by id for update;
  select * into u from public.updates_queue where id = p_id;
  -- Review: de plek (en via cascade het voorstel) kan verwijderd zijn terwijl we op de plek wachtten
  if not found then raise exception 'Onbekende update'; end if;
  if u.status <> 'pending' then raise exception 'Deze update is al afgehandeld'; end if;

  -- Eerst de regel, dan de tijd (de tijd hoort bij een vaste regel)
  for g in select * from public.updates_queue where id = any (v_ids) and status = 'pending'
           order by (field_changed = 'departure') desc loop
    perform private.apply_queue_row(g);
    if g.field_changed in ('departure', 'checkout_until') then
      v_departure := true;
      v_owner := v_owner and g.source = 'eigenaar';
    end if;
    if g.submission_id is not null and not (g.submission_id = any (v_subs)) then v_subs := v_subs || g.submission_id; end if;
  end loop;

  if v_departure then
    perform private.mark_departure_checked(u.place_id, case when v_owner then 'eigenaar' else 'beheer' end);
  elsif v_before.departure_checked_at is not null then
    -- Backlog 75: alleen de notitie (of een ander veld) veranderde en de trigger maakte de controle leeg. Zet hem terug
    -- als vertrekregel en tijd gelijk bleven.
    update public.places
       set departure_check = v_before.departure_check,
           departure_checked_at = v_before.departure_checked_at,
           departure_checked_by = v_before.departure_checked_by
     where id = u.place_id
       and departure_checked_at is null
       and (departure, checkout_until) is not distinct from (v_before.departure, v_before.checkout_until);
  end if;
  foreach s in array v_subs loop perform private.close_submission(s); end loop;
  return jsonb_build_object('id', u.id, 'status', 'approved', 'ids', to_jsonb(v_ids));
end $$;
