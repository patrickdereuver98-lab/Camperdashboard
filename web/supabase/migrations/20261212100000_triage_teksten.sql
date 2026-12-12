-- T6 (backlog 68): de Triage Inbox toont het advies per voorstel. Het advies gebruikt de bewaarde tekst van de plek
-- (private.page_texts), die de browser niet leest. Deze functie geeft die tekst alleen aan een beheerder, alleen voor
-- plekken met een wachtend voorstel, en wijzigt niets. De API-route /api/admin/triage-advies rekent het advies uit
-- (web/src/lib/triage-advies.mjs) en stuurt de browser alleen het advies en een kort bewijs.
-- Achterwaarts compatibel: een nieuwe functie, geen bestaande tabel of functie verandert.

create or replace function public.admin_triage_teksten()
returns table (update_id uuid, tekst text)
language plpgsql
stable
security definer
set search_path to ''
as $$
begin
  if not public.is_admin() then raise exception 'Geen toegang' using errcode = '42501'; end if;
  return query
    select u.id, t.text
    from public.updates_queue u
    join private.page_texts t on t.place_id = u.place_id
    where u.status = 'pending';
end;
$$;

revoke all on function public.admin_triage_teksten() from public, anon;
grant execute on function public.admin_triage_teksten() to authenticated;
