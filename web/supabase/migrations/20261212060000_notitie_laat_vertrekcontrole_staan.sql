-- Backlog 75 (T1, 12 december 2026): een goedgekeurd voorstel voor de tijdnotitie (times_note) laat de
-- vertrekcontrole staan.
-- Probleem: de trigger private.places_before_write maakt departure_check, departure_checked_at en
-- departure_checked_by leeg zodra departure, checkout_until of times_note verandert zonder nieuwe controledatum.
-- public.admin_apply_update zet de controle alleen terug (via private.mark_departure_checked) bij een voorstel voor
-- departure of checkout_until. Een goedgekeurd notitie-voorstel (R61 of wissen, sinds 20261211060000) maakte de
-- controle dus leeg. Op 12 december 06:10 UTC wachtten 33 notitie-voorstellen, waarvan 24 bij een plek met controle.
-- Bedoeling (PRD: de vertrekregel is het kernfeit; de bronzin staat alleen in beheer): de controle gaat over de
-- vertrekregel en de tijd. Blijven die gelijk, dan blijft de controle staan, met haar oude datum en wie hem deed
-- (beheer keek naar de notitie, niet opnieuw naar de regel). De trigger zelf blijft streng: verandert een lezing de
-- notitie buiten de inbox, dan vervalt de controle zoals voorheen.
-- Ook een oordeel 'voorwaardelijk' of 'afgewezen' komt terug (review): leegmaken zou de plek van Overige naar Zonder
-- vertrektijd schuiven (leeg en 'bevestigd' staan daar allebei), en dat is de minder voorzichtige kant op. Op
-- 12 december hadden de 24 plekken 23 keer 'bevestigd' en 1 keer 'afgewezen'.
-- Achterwaarts compatibel: alleen deze functie; geen tabel of kolom verandert, geen data wijzigt. De herstel-update
-- raakt vertrekregel, tijd en notitie niet, dus de publicatiestatus blijft wat de goedkeuring zelf al gaf.
-- Basis: admin_apply_update uit 20261106100200 (gelijk aan live op 12 december 06:10 UTC).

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
  select * into u from public.updates_queue where id = p_id for update;
  if not found then raise exception 'Onbekende update'; end if;
  if u.status <> 'pending' then raise exception 'Deze update is al afgehandeld'; end if;

  -- Backlog 75: de controle van vóór de goedkeuring, om terug te zetten als regel en tijd gelijk blijven
  select * into v_before from public.places where id = u.place_id for update;

  v_ids := private.queue_group(u);
  -- Eerst de regel, dan de tijd (de tijd hoort bij een vaste regel)
  for g in select * from public.updates_queue where id = any (v_ids) and status = 'pending'
           order by (field_changed = 'departure') desc for update loop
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
