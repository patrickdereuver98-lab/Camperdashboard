-- Zelf je account verwijderen (AVG art. 17). Poetsronde 1 december 2026: de functie stond niet (meer) live, terwijl
-- /account hem aanroept; de knop stuurde je daardoor door naar het contactformulier.
--
-- Tweestaps: de knop in /account en daarna het woord VERWIJDEREN intypen; de functie controleert dat woord zelf.
-- Wat er gebeurt (foreign keys op auth.users, live gecontroleerd 1 december 2026):
--   cascade:  profiles, user_trips, user_vehicles, user_expenses, crowd_reports, crowd_watches, push_subscriptions,
--             shared_trips (als eigenaar), shared_trip_members, admins
--   set null: reviews, place_photos, submissions, updates_queue, shared_trips.updated_by
-- Een gepubliceerde review blijft staan "zonder koppeling aan jou" (privacyverklaring): daarom ook het e-mailadres
-- van de schrijver leeg. De papieren in storage (`vehicle-docs`) haalt de browser eerst zelf weg.
create or replace function public.delete_my_account(p_confirm text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Niet ingelogd'; end if;
  if upper(trim(coalesce(p_confirm, ''))) <> 'VERWIJDEREN' then
    raise exception 'Typ VERWIJDEREN om je account te verwijderen';
  end if;
  update public.reviews set author_email = null where user_id = v_uid;
  update public.submissions set contact_email = null, contact_name = null where user_id = v_uid;
  delete from auth.users where id = v_uid;
end $$;

revoke all on function public.delete_my_account(text) from public, anon;
grant execute on function public.delete_my_account(text) to authenticated;
