-- A3 (sprintplan 8 december 2026), deel 1: de Plekken-zone van de beheer-startpagina krijgt per getal een trend van
-- 14 dagen uit echte historie. Die historie bestond niet: er werd nergens een dagstand bewaard, en terugrekenen uit
-- field_log of place_history klopt niet (statuswissels en publicaties staan er niet volledig in). Daarom:
--
--   private.plekken_tellen()         de getallen van nu, met dezelfde regels als de beheerschermen
--                                    (verdachte prijzen = price-check.ts, dubbelen = admin_duplicate_candidates op 150 m)
--   private.plekken_dagstand          één rij per dag (Nederlandse datum), gevuld door de cron 'plekken-dagstand'
--   private.plekken_dagstand_meten()  schrijft de stand van vandaag (upsert: opnieuw meten overschrijft dezelfde dag)
--   public.admin_plekken_zone()       alleen beheerders (is_admin, met tweestap): nu, nieuw vandaag en deze week,
--                                     nieuw per dag (uit created_at, dat is echte historie) en de dagstanden van 14 dagen
--
-- Dagen zonder meting blijven leeg; de trend begint op de dag dat deze migratie live gaat. Nooit een verzonnen punt.
-- Achterwaarts compatibel: alleen nieuwe objecten, niets bestaands verandert. Live zetten na het samenvoegen van de code.

create table if not exists private.plekken_dagstand (
  dag date primary key,
  gemeten_op timestamptz not null default now(),
  gepubliceerd integer not null,
  concept integer not null,
  met_vertrekregel integer not null,
  zonder_prijs integer not null,
  verdachte_prijs integer not null,
  dubbelen integer not null
);
alter table private.plekken_dagstand enable row level security;
revoke all on private.plekken_dagstand from public, anon, authenticated, service_role;
comment on table private.plekken_dagstand is
  'A3: dagelijkse stand van de plekken voor de trend op de beheer-startpagina. Dagen zonder meting ontbreken (geen gok). Geen persoonsgegevens.';

-- De getallen van nu. Eén plek voor de definities, zodat de dagstand en het dashboard hetzelfde tellen.
--  - gepubliceerd, concept: status, zonder samengevoegde plekken (zelfde als admin_dashboard 'core' en 'drafts')
--  - met_vertrekregel, zonder_prijs: van de gepubliceerde plekken (zelfde als admin_dashboard 'core')
--  - verdachte_prijs: de regel van web/src/lib/price-check.ts (suspiciousPrice) op niet-verborgen plekken, zoals de
--    weergave Verdachte prijzen op /admin/plekken: camping of vakantiepark onder € 8, of hoogste tarief meer dan
--    4 keer de vanaf-prijs. Wijzigt die regel, pas dan ook deze functie aan (de herbouwtest 12 legt hem vast).
--  - dubbelen: paren binnen 150 m (standaard op /admin/dubbelen), niet verborgen, niet samengevoegd, niet weggewuifd
create or replace function private.plekken_tellen()
returns jsonb
language sql
stable
security definer
set search_path to ''
as $$
  select jsonb_build_object(
    'gepubliceerd', (select count(*) from public.places where status = 'published' and merged_into is null),
    'concept', (select count(*) from public.places where status = 'draft' and merged_into is null),
    'met_vertrekregel', (select count(*) from public.places
                           where status = 'published' and merged_into is null and departure is not null),
    'zonder_prijs', (select count(*) from public.places
                       where status = 'published' and merged_into is null and price_eur is null),
    'verdachte_prijs', (select count(*) from (
        select p.price_eur,
               (p.kind = 'camping' or p.name ~* '\y(camping|vakantiepark|recreatiepark|vakantiecentrum|resort)\y') as camping,
               replace((regexp_match(p.price_note, '^vanaf\s*€\s*(\d+(?:,\d+)?)', 'i'))[1], ',', '.')::numeric as laag,
               replace((regexp_match(p.price_note, 'hoogste[^€]*€\s*(\d+(?:,\d+)?)', 'i'))[1], ',', '.')::numeric as hoog
          from public.places p
         where p.status <> 'hidden' and p.price_eur > 0) v
       where (v.camping and v.price_eur < 8)
          or (v.laag > 0 and v.hoog is not null and v.hoog / nullif(v.laag, 0) > 4)),
    'dubbelen', (select count(*)
        from public.places a
        join public.places b
          on a.id < b.id
         and b.geom operator(extensions.&&) extensions.st_expand(a.geom, 150 / 60000.0)
       where a.merged_into is null and b.merged_into is null
         and a.status <> 'hidden' and b.status <> 'hidden'
         and extensions.st_dwithin(a.geom::extensions.geography, b.geom::extensions.geography, 150)
         and not exists (select 1 from public.duplicate_dismissals d where d.a = a.id and d.b = b.id))
  );
$$;
revoke all on function private.plekken_tellen() from public, anon, authenticated, service_role;

create or replace function private.plekken_dagstand_meten()
returns void
language plpgsql
security definer
set search_path to ''
as $$
declare
  t jsonb := private.plekken_tellen();
begin
  insert into private.plekken_dagstand
    (dag, gemeten_op, gepubliceerd, concept, met_vertrekregel, zonder_prijs, verdachte_prijs, dubbelen)
  values ((now() at time zone 'Europe/Amsterdam')::date, now(),
          (t ->> 'gepubliceerd')::int, (t ->> 'concept')::int, (t ->> 'met_vertrekregel')::int,
          (t ->> 'zonder_prijs')::int, (t ->> 'verdachte_prijs')::int, (t ->> 'dubbelen')::int)
  on conflict (dag) do update set
    gemeten_op = excluded.gemeten_op,
    gepubliceerd = excluded.gepubliceerd,
    concept = excluded.concept,
    met_vertrekregel = excluded.met_vertrekregel,
    zonder_prijs = excluded.zonder_prijs,
    verdachte_prijs = excluded.verdachte_prijs,
    dubbelen = excluded.dubbelen;
end $$;
revoke all on function private.plekken_dagstand_meten() from public, anon, authenticated, service_role;

create or replace function public.admin_plekken_zone()
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $$
declare
  vandaag date := (now() at time zone 'Europe/Amsterdam')::date;
begin
  if not public.is_admin() then raise exception 'Geen toegang' using errcode = '42501'; end if;

  return jsonb_build_object(
    'generated_at', now(),
    'vandaag', vandaag,
    'nu', private.plekken_tellen(),
    -- Nieuw: plekken die nu nog bestaan (niet verborgen, niet samengevoegd), naar de dag van toevoegen
    'nieuw_vandaag', (select count(*) from public.places
                        where status <> 'hidden' and merged_into is null
                          and (created_at at time zone 'Europe/Amsterdam')::date = vandaag),
    'nieuw_week', (select count(*) from public.places
                     where status <> 'hidden' and merged_into is null
                       and (created_at at time zone 'Europe/Amsterdam')::date > vandaag - 7),
    'nieuw_per_dag', (select coalesce(jsonb_agg(jsonb_build_object('dag', dag, 'n', n) order by dag), '[]')
        from (select (created_at at time zone 'Europe/Amsterdam')::date as dag, count(*) as n
                from public.places
               where status <> 'hidden' and merged_into is null
                 and created_at >= (vandaag - 13)::timestamp at time zone 'Europe/Amsterdam'
               group by 1) x),
    -- Dagstanden van de afgelopen 14 dagen; een dag zonder meting staat er niet in
    'dagstand', (select coalesce(jsonb_agg(jsonb_build_object(
          'dag', s.dag, 'gepubliceerd', s.gepubliceerd, 'concept', s.concept,
          'met_vertrekregel', s.met_vertrekregel, 'zonder_prijs', s.zonder_prijs,
          'verdachte_prijs', s.verdachte_prijs, 'dubbelen', s.dubbelen) order by s.dag), '[]')
        from private.plekken_dagstand s where s.dag > vandaag - 14),
    'eerste_meting', (select min(dag) from private.plekken_dagstand)
  );
end $$;
revoke all on function public.admin_plekken_zone() from public, anon, authenticated, service_role;
grant execute on function public.admin_plekken_zone() to authenticated;
grant execute on function public.admin_plekken_zone() to service_role;

-- Elke avond om 21:50 UTC (22:50 in de winter, 23:50 in de zomer): dan valt de meting altijd op dezelfde Nederlandse dag
select cron.schedule('plekken-dagstand', '50 21 * * *', $$select private.plekken_dagstand_meten()$$);

-- Meteen een eerste stand, zodat de trend vandaag begint
select private.plekken_dagstand_meten();
