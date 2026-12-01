-- Account verwijderen, aangevuld na de databasereview van 1 december 2026 (README 146).
-- Wat niet online staat, hoort na het verwijderen niet bij ons achter te blijven:
--   - reviews die nog wachten of zijn afgewezen: weg (alleen goedgekeurde blijven staan, zonder koppeling);
--   - inzendingen die nog niet verwerkt zijn: weg;
--   - foto's die nog wachten: afgewezen, zodat ze nooit online komen (het bestand haalt beheer weg; een gebruiker mag
--     in de bucket `place-photos` niets verwijderen);
--   - papieren in `vehicle-docs`: de browser haalt ze eerst weg; staan er nog, dan stopt de functie, zodat er nooit
--     privédocumenten zonder eigenaar achterblijven.
-- Supportberichten (tickets) hangen aan een e-mailadres, niet aan het account, en volgen hun eigen termijn
-- (12 maanden na sluiten); zo staat het in de privacyverklaring.
create or replace function public.delete_my_account(p_confirm text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'Niet ingelogd'; end if;
  if upper(trim(coalesce(p_confirm, ''))) <> 'VERWIJDEREN' then
    raise exception 'Typ VERWIJDEREN om je account te verwijderen';
  end if;
  if exists (select 1 from storage.objects where bucket_id = 'vehicle-docs' and name like v_uid::text || '/%') then
    raise exception 'Je papieren konden niet worden verwijderd. Probeer het opnieuw.';
  end if;
  delete from public.reviews where user_id = v_uid and status <> 'approved';
  update public.reviews set author_email = null where user_id = v_uid;
  delete from public.submissions where user_id = v_uid and status = 'nieuw';
  update public.submissions set contact_email = null, contact_name = null where user_id = v_uid;
  update public.place_photos set status = 'rejected' where user_id = v_uid and status = 'pending';
  delete from auth.users where id = v_uid;
end $$;

revoke all on function public.delete_my_account(text) from public, anon;
grant execute on function public.delete_my_account(text) to authenticated;
