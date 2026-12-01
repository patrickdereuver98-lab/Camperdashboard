-- Bewaartermijn voor de tekst van Google-reviews die de review-lezer gebruikt (poetsronde 1 december 2026, AVG art. 5
-- lid 1 sub e). De tabel bewaart geen naam van de schrijver, maar de tekst kan persoonsgegevens bevatten.
-- Grens = de regel van de review-lezer zelf (MAX_AGE_MONTHS = 24, bronnenbeleid §2): een oudere review of een review
-- zonder datum telt nooit mee, dus bewaren heeft geen doel. Vermeld in de privacyverklaring.
select cron.unschedule('google-reviews-retention') where exists (select 1 from cron.job where jobname = 'google-reviews-retention');
select cron.schedule(
  'google-reviews-retention',
  '43 3 * * *',
  $$delete from private.place_google_reviews
     where published_at is null and fetched_at < now() - interval '30 days'
        or published_at < now() - interval '24 months'$$
);
