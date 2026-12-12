-- D2 rest (backlog 48): de bewaking mailt bij een nieuw of opgelost alarm (stil leeskanaal, site onbereikbaar, back-up
-- mislukt, en de andere fouten van web/scripts/check-health.mjs). De bewaker-run draait elk uur web/scripts/alarm.mjs;
-- dat leest hier wat de vorige run zag, legt elke run vast en mailt via Resend (de bestaande koppeling, geen sleutel in
-- de database of in een Edge Function).
--   private.alarm_instelling: één rij met het adres voor alarmmails. Leeg = geen mail (vraag P24 aan Patrick); zetten met
--     `update private.alarm_instelling set adres = '…', gewijzigd_at = now();`. Het adres staat nooit in de repo.
--   private.alarm_run: per run de uitkomst van health() (de volgende run vergelijkt daarmee), de open alarmen en wat er
--     met de mail gebeurde. Bewaartermijn 30 dagen: elke nieuwe rij ruimt de oude op, geen cron nodig.
-- Geen persoonsgegevens in alarm_run: een check weigert e-mailadressen en sleutelvormen (zelfde lijst als github_stand).
-- Achterwaarts compatibel: alleen nieuwe tabellen en functies in `private`, alleen voor de eigenaar (postgres).

create table if not exists private.alarm_instelling (
  id boolean primary key default true,
  adres text,
  gewijzigd_at timestamptz not null default now(),
  constraint alarm_instelling_een_rij check (id),
  constraint alarm_instelling_adres check (
    adres is null or (char_length(adres) <= 254 and adres ~ '^[^@[:space:]]{1,64}@[^@[:space:]]+\.[^@[:space:]]{2,}$'))
);
insert into private.alarm_instelling (id) values (true) on conflict (id) do nothing;
alter table private.alarm_instelling enable row level security;
revoke all on table private.alarm_instelling from public, anon, authenticated, service_role;

create table if not exists private.alarm_run (
  id bigint generated always as identity primary key,
  gedraaid_at timestamptz not null default now(),
  health jsonb,
  alarmen jsonb not null,
  mail text not null,
  nieuw integer not null default 0,
  opgelost integer not null default 0,
  reden text,
  constraint alarm_run_mail check (mail in ('verstuurd', 'niets_nieuw', 'geen_adres', 'mislukt')),
  constraint alarm_run_vorm check (
    jsonb_typeof(alarmen) = 'array'
    and (health is null or jsonb_typeof(health) = 'object')
    and nieuw >= 0 and opgelost >= 0
    and octet_length(alarmen::text) <= 20000
    and (health is null or octet_length(health::text) <= 20000)
    and (reden is null or char_length(reden) <= 300)),
  constraint alarm_run_geen_geheimen check (
    (alarmen::text || coalesce(reden, '')) !~* '[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}'
    and (alarmen::text || coalesce(reden, ''))
        !~ '(sbp_|sb_secret_|sb_publishable_|(^|[^A-Za-z0-9_])re_[A-Za-z0-9]{20,}|ghp_|gho_|ghs_|ghu_|ghr_|github_pat_|glpat-|AKIA[0-9A-Z]{16}|(^|[^A-Za-z0-9])sk-[A-Za-z0-9_-]{16,}|eyJ[A-Za-z0-9_-]{16})')
);
create index if not exists alarm_run_gedraaid on private.alarm_run (gedraaid_at desc, id desc);
alter table private.alarm_run enable row level security;
revoke all on table private.alarm_run from public, anon, authenticated, service_role;

-- Wat het script nodig heeft, in één aanroep:
--   vorige_health  health() van de laatste run die health() kon lezen (voor de daling ten opzichte van de vorige run),
--                  of null;
--   gemeld         de alarmen van de laatste run waarvan de mail goed afliep (verstuurd of niets nieuws), of null als
--                  er nog nooit een is gemeld: wat sindsdien niet gemaild kon worden (geen adres, Resend weigerde)
--                  telt bij de volgende run opnieuw als nieuw (ook als de laatste goede run na 30 dagen is opgeruimd);
--   site           de laatste drie afgeronde controles van de site door private.ops_probe (elke 10 minuten);
--   adres          het adres voor alarmmails, of null.
create or replace function private.alarm_lees()
returns jsonb
language sql
stable
set search_path to ''
as $$
  select jsonb_build_object(
    'vorige_health', (select r.health from private.alarm_run r where r.health is not null order by r.gedraaid_at desc, r.id desc limit 1),
    'gemeld', (select r.alarmen from private.alarm_run r where r.mail in ('verstuurd', 'niets_nieuw')
                order by r.gedraaid_at desc, r.id desc limit 1),
    'site', coalesce((select jsonb_agg(jsonb_build_object('at', l.ts, 'status', l.status, 'bericht', l.message) order by l.ts desc)
                        from (select ts, status, message from public.admin_logs
                               where kind = 'api' and source = 'site' and status in ('ok', 'failed')
                               order by ts desc limit 3) l), '[]'::jsonb),
    'adres', (select i.adres from private.alarm_instelling i where i.id));
$$;
revoke all on function private.alarm_lees() from public, anon, authenticated, service_role;

-- Eén run vastleggen; geeft het id terug. Ruimt rijen ouder dan 30 dagen op.
create or replace function private.alarm_schrijf(p jsonb)
returns bigint
language plpgsql
set search_path to ''
as $$
declare
  v_id bigint;
begin
  insert into private.alarm_run (health, alarmen, mail, nieuw, opgelost, reden)
  values (case when jsonb_typeof(p -> 'health') = 'object' then p -> 'health' end,
          coalesce(p -> 'alarmen', '[]'::jsonb),
          p ->> 'mail',
          coalesce((p ->> 'nieuw')::integer, 0),
          coalesce((p ->> 'opgelost')::integer, 0),
          p ->> 'reden')
  returning id into v_id;
  delete from private.alarm_run where gedraaid_at < now() - interval '30 days';
  return v_id;
end $$;
revoke all on function private.alarm_schrijf(jsonb) from public, anon, authenticated, service_role;
