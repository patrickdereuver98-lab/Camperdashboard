-- A5 (backlog 28, besluit Patrick 11 december 2026): de Updates-zone toont een momentopname van GitHub (open PR's met
-- CI- en merge-stand en regels, de laatste deploys naar productie, Dependabot-meldingen). Geen token in een Edge
-- Function: de bewaker-run draait web/scripts/github-stand.mjs (alleen lezen met `gh api`) en schrijft één rij via
-- web/scripts/sql.sh (als postgres) met private.github_stand_schrijf. Beheer leest de laatste rij met
-- public.admin_github_stand(); het moment van ophalen gaat mee, zodat de zone een oude stand grijs toont.
--
-- Geen persoonsgegevens en geen geheimen: geen GitHub-namen, en een check weigert e-mailadressen en sleutelvormen
-- (zelfde lijst als private.autopilot_log). Bewaartermijn 7 dagen: elke nieuwe rij ruimt de oude op, geen cron nodig.
--
-- Achterwaarts compatibel: alleen een nieuwe tabel en nieuwe functies. Los van de site uit te rollen.

create table if not exists private.github_stand (
  id bigint generated always as identity primary key,
  opgehaald_at timestamptz not null default now(),
  data jsonb not null,
  constraint github_stand_vorm check (
    jsonb_typeof(data) = 'object'
    and data ?& array['pulls', 'deploys', 'dependabot', 'fouten']
    and jsonb_typeof(data -> 'pulls') in ('array', 'null')
    and jsonb_typeof(data -> 'deploys') in ('array', 'null')
    and jsonb_typeof(data -> 'dependabot') in ('object', 'null')
    and jsonb_typeof(data -> 'fouten') = 'array'
    and octet_length(data::text) <= 200000),
  constraint github_stand_geen_geheimen check (
    data::text !~* '[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}'
    and data::text
        !~ '(sbp_|sb_secret_|sb_publishable_|ghp_|gho_|ghs_|ghu_|ghr_|github_pat_|glpat-|AKIA[0-9A-Z]{16}|(^|[^A-Za-z0-9])sk-[A-Za-z0-9_-]{16,}|eyJ[A-Za-z0-9_-]{16})')
);
create index if not exists github_stand_opgehaald on private.github_stand (opgehaald_at desc, id desc);
alter table private.github_stand enable row level security;
revoke all on table private.github_stand from public, anon, authenticated, service_role;

-- Momentopname wegschrijven; geeft het id terug. Ruimt rijen ouder dan 7 dagen op. Alleen de eigenaar (postgres).
create or replace function private.github_stand_schrijf(p_data jsonb)
returns bigint
language plpgsql
set search_path to ''
as $$
declare
  v_id bigint;
begin
  insert into private.github_stand (data) values (p_data) returning id into v_id;
  delete from private.github_stand where opgehaald_at < now() - interval '7 days';
  return v_id;
end $$;
revoke all on function private.github_stand_schrijf(jsonb) from public, anon, authenticated, service_role;

-- Voor het dashboard: de laatste momentopname met het moment van ophalen, of null als er nog geen is. Alleen beheerders
-- (met tweestap, via is_admin()).
create or replace function public.admin_github_stand()
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $$
declare
  out jsonb;
begin
  if not public.is_admin() then raise exception 'Geen toegang' using errcode = '42501'; end if;
  select jsonb_build_object('generated_at', now(), 'opgehaald_at', s.opgehaald_at, 'stand', s.data)
    into out
    from (select 1) x
    left join lateral (
      select g.opgehaald_at, g.data from private.github_stand g order by g.opgehaald_at desc, g.id desc limit 1) s on true;
  return out;
end $$;

revoke all on function public.admin_github_stand() from public, anon, authenticated, service_role;
grant execute on function public.admin_github_stand() to authenticated;
