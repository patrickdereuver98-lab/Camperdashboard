-- A10 (sprintplan 8 december 2026, verzoek Patrick): de autopilot live in het beheerdashboard. Elke sub-sessie
-- (bouwer, bewaker, planner, kwaliteitscontrole, briefing) schrijft zelf haar start, mijlpalen en uitkomst met
-- web/scripts/autopilot-log.mjs (via web/scripts/sql.sh, als postgres). Beheer leest het met public.admin_autopilot().
--
-- Geen persoonsgegevens en geen geheimen: alleen rol, taak, branch, PR-nummer en een korte zin. Een check weigert
-- e-mailadressen (ook `git@github.com`, bewust streng) en de bekende vormen van sleutels (Supabase, GitHub, GitLab,
-- AWS, JWT, sk-), in run, branch, taak en bericht. Bewaartermijn 90 dagen: elke nieuwe
-- melding ruimt de oude op, zodat er geen extra cron nodig is.
--
-- Achterwaarts compatibel: alleen een nieuwe tabel en nieuwe functies. Los van de site uit te rollen.

create table if not exists private.autopilot_log (
  id bigint generated always as identity primary key,
  ts timestamptz not null default now(),
  run text not null check (run ~ '^[A-Za-z0-9._/-]{1,120}$'),
  rol text not null check (rol in ('bouwer', 'bewaker', 'planner', 'kwaliteit', 'briefing', 'orchestrator')),
  stap text not null check (stap in ('start', 'mijlpaal', 'klaar', 'vastgelopen')),
  taak text check (char_length(taak) <= 200),
  branch text check (branch ~ '^[A-Za-z0-9._/-]{1,200}$'),
  pr integer check (pr > 0),
  bericht text check (char_length(bericht) <= 500),
  constraint autopilot_log_geen_geheimen check (
    concat_ws(' ', run, branch, taak, bericht) !~* '[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}'
    and concat_ws(' ', run, branch, taak, bericht)
        !~ '(sbp_|sb_secret_|sb_publishable_|ghp_|gho_|ghs_|ghu_|ghr_|github_pat_|glpat-|AKIA[0-9A-Z]{16}|(^|[^A-Za-z0-9])sk-[A-Za-z0-9_-]{16,}|eyJ[A-Za-z0-9_-]{16})')
);
create index if not exists autopilot_log_run_ts on private.autopilot_log (run, ts);
create index if not exists autopilot_log_ts on private.autopilot_log (ts);
alter table private.autopilot_log enable row level security;
revoke all on table private.autopilot_log from public, anon, authenticated, service_role;

-- Melding wegschrijven; geeft het id terug. Ruimt meldingen ouder dan 90 dagen op. Alleen de eigenaar (postgres) mag
-- hem aanroepen, dus geen security definer nodig.
create or replace function private.autopilot_meld(
  p_run text, p_rol text, p_stap text, p_bericht text default null,
  p_taak text default null, p_branch text default null, p_pr integer default null)
returns bigint
language plpgsql
set search_path to ''
as $$
declare
  v_id bigint;
begin
  insert into private.autopilot_log (run, rol, stap, taak, branch, pr, bericht)
  values (p_run, p_rol, p_stap, nullif(btrim(p_taak), ''), nullif(btrim(p_branch), ''), p_pr, nullif(btrim(p_bericht), ''))
  returning id into v_id;
  delete from private.autopilot_log where ts < now() - interval '90 days';
  return v_id;
end $$;
revoke all on function private.autopilot_meld(text, text, text, text, text, text, integer) from public, anon, authenticated, service_role;

-- Voor het dashboard: de runs met een melding in de laatste 7 dagen (hoogstens 40), nieuwste activiteit eerst. Per run de laatst
-- bekende taak, branch en PR, start, laatste stap en uitkomst, en de laatste 12 stappen. Alleen beheerders.
create or replace function public.admin_autopilot()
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

  select jsonb_build_object(
    'generated_at', now(),
    'runs', coalesce(jsonb_agg(r.run_json order by r.last_at desc), '[]'::jsonb))
    into out
    from (
      select g.last_at, jsonb_build_object(
               'run', g.run,
               'rol', g.rol,
               'taak', g.taak,
               'branch', g.branch,
               'pr', g.pr,
               'started_at', g.started_at,
               'last_at', g.last_at,
               'last_stap', g.last_stap,
               'last_bericht', g.last_bericht,
               'uitkomst', g.uitkomst,
               'stappen', g.stappen) run_json
        from (
          select l.run,
                 (array_agg(l.rol order by l.ts desc, l.id desc))[1] rol,
                 (array_agg(l.taak order by l.ts desc, l.id desc) filter (where l.taak is not null))[1] taak,
                 (array_agg(l.branch order by l.ts desc, l.id desc) filter (where l.branch is not null))[1] branch,
                 (array_agg(l.pr order by l.ts desc, l.id desc) filter (where l.pr is not null))[1] pr,
                 coalesce(min(l.ts) filter (where l.stap = 'start'), min(l.ts)) started_at,
                 max(l.ts) last_at,
                 (array_agg(l.stap order by l.ts desc, l.id desc))[1] last_stap,
                 (array_agg(l.bericht order by l.ts desc, l.id desc))[1] last_bericht,
                 -- een uitkomst telt alleen als hij na de laatste start van dezelfde run kwam
                 (array_agg(l.stap order by l.ts desc, l.id desc)
                    filter (where l.stap in ('klaar', 'vastgelopen') and l.id > coalesce(l.laatste_start, 0)))[1] uitkomst,
                 (select coalesce(jsonb_agg(jsonb_build_object('at', s.ts, 'stap', s.stap, 'bericht', s.bericht) order by s.ts, s.id), '[]'::jsonb)
                    from (select x.id, x.ts, x.stap, x.bericht from private.autopilot_log x
                           where x.run = l.run order by x.ts desc, x.id desc limit 12) s) stappen
            from (select y.*, max(y.id) filter (where y.stap = 'start') over (partition by y.run) laatste_start
                    from private.autopilot_log y) l
           where l.run in (select run from private.autopilot_log where ts > now() - interval '7 days')
           group by l.run
           order by max(l.ts) desc
           limit 40) g) r;
  return out;
end $$;

revoke all on function public.admin_autopilot() from public, anon, authenticated, service_role;
grant execute on function public.admin_autopilot() to authenticated;
