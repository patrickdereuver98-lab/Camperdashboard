-- Taak 32 (review 16 november 2026, R75 deel d): bewaartermijnen voor de beheertabellen die er nog geen hadden.
--
-- private.verwijderde_plekken (515 rijen op 10 december, 115 met e-mail en 175 met telefoon in `gegevens`):
--   de blokkade op opnieuw aanmaken (weiger_verwijderde_plek, geo_eerder_verwijderd en de Google-kandidaten) kijkt
--   alleen zes maanden terug (R68). Daarna is de rij alleen nog een spoor van wat er weg is en waarom. Na zes maanden
--   houdt `gegevens` daarom alleen sleutels zonder persoonsgegevens (soort, ligging, plaats, provincie, status, datum);
--   e-mail, telefoon, adres, beheerder, foto's en bronnen gaan eruit. Na 24 maanden is de rij weg (zelfde termijn als
--   place_history).
-- public.audit_log (5.729 rijen, met actor_email van beheerders): 24 maanden, zelfde termijn als place_history.
-- public.admin_logs heeft al een termijn in public.ops_probe() (ok na 30 dagen, de rest na 180 dagen); die staat nu ook
--   in de spec (05-backend-schema, "Bewaren en verwijderen"). Hier verandert daar niets aan.
--
-- Uitgevoerd door de bestaande cron `retention` (03:17). Alleen de drie gemarkeerde blokken zijn nieuw; de rest is gelijk
-- aan de live functie op 10 december 2026 (pg_get_functiondef). Achterwaarts compatibel: zelfde naam, zelfde
-- terugkeertype, de uitkomst krijgt drie sleutels erbij.

CREATE OR REPLACE FUNCTION private.apply_retention()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r jsonb := '{}'; n int;
  -- Taak 32: wat er na zes maanden in verwijderde_plekken.gegevens mag blijven (geen persoonsgegevens)
  houden text[] := array['kind', 'lat', 'lng', 'town', 'province', 'status', 'created_at'];
begin
  delete from public.events where ts < now() - interval '13 months';
  get diagnostics n = row_count; r := r || jsonb_build_object('events', n);
  delete from public.consent_log where ts < now() - interval '24 months';
  get diagnostics n = row_count; r := r || jsonb_build_object('consent_log', n);
  delete from public.app_logs where (level <> 'error' and ts < now() - interval '90 days') or ts < now() - interval '12 months';
  get diagnostics n = row_count; r := r || jsonb_build_object('app_logs', n);
  delete from public.reviews where status = 'rejected' and created_at < now() - interval '3 months';
  get diagnostics n = row_count; r := r || jsonb_build_object('rejected_reviews', n);
  delete from public.tickets where status in ('opgelost', 'gesloten') and updated_at < now() - interval '12 months';
  get diagnostics n = row_count; r := r || jsonb_build_object('tickets', n);
  update public.submissions set contact_name = null, contact_email = null
   where status <> 'nieuw' and created_at < now() - interval '12 months' and (contact_name is not null or contact_email is not null);
  get diagnostics n = row_count; r := r || jsonb_build_object('submission_contacts', n);
  delete from public.osm_staging where processed_at < now() - interval '14 days';
  get diagnostics n = row_count; r := r || jsonb_build_object('osm_staging', n);
  delete from private.rate_counter where window_start < now() - interval '2 days';
  -- Taak 32 (nieuw): na zes maanden alleen het spoor zonder persoonsgegevens, na 24 maanden weg
  update private.verwijderde_plekken v
     set gegevens = coalesce((select jsonb_object_agg(e.key, e.value) from jsonb_each(v.gegevens) e
                               where e.key = any (houden)), '{}'::jsonb)
   where v.removed_at < now() - interval '6 months'
     and jsonb_typeof(v.gegevens) = 'object'
     and exists (select 1 from jsonb_object_keys(v.gegevens) k where k <> all (houden));
  get diagnostics n = row_count; r := r || jsonb_build_object('verwijderde_plekken_ingekort', n);
  delete from private.verwijderde_plekken where removed_at < now() - interval '24 months';
  get diagnostics n = row_count; r := r || jsonb_build_object('verwijderde_plekken', n);
  -- Taak 32 (nieuw): audit_log 24 maanden
  delete from public.audit_log where ts < now() - interval '24 months';
  get diagnostics n = row_count; r := r || jsonb_build_object('audit_log', n);
  delete from cron.job_run_details where end_time < now() - interval '7 days';
  get diagnostics n = row_count; r := r || jsonb_build_object('cron_runs', n);
  perform private.log('info', 'retention', 'Bewaartermijnen toegepast', r);
  return r;
end $function$
;
