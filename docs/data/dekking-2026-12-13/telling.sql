-- Backlog 84 (13 december 2026): uitgangspunt van de telling. Alleen lezen; draaien met web/scripts/sql.sh -f.
-- De indeling per reden staat in web/scripts/dekking.mjs (die leest dezelfde plekken plus de bewaarde tekst).
-- Uitkomst 13 december 06:19 UTC: 2.494 gepubliceerd, 1.710 met vertrekregel, 1.544 met prijs; 784 zonder regel
-- (746 met website), 950 zonder prijs (915 met website), 236 zonder allebei.
select count(*)                                                                         as gepubliceerd,
       count(*) filter (where departure is not null)                                    as met_vertrekregel,
       count(*) filter (where price_eur is not null)                                    as met_prijs,
       count(*) filter (where departure is null)                                        as zonder_regel,
       count(*) filter (where departure is null and nullif(website, '') is not null)    as zonder_regel_met_website,
       count(*) filter (where price_eur is null)                                        as zonder_prijs,
       count(*) filter (where price_eur is null and nullif(website, '') is not null)    as zonder_prijs_met_website,
       count(*) filter (where departure is null and price_eur is null)                  as zonder_allebei
  from public.places
 where status = 'published' and merged_into is null;

-- Waarom 140 plekken zonder prijs een afgewezen voorstel hebben (13 december: 171 rijen; 20 november pipeline 14,
-- 21 november AI-lezer 11, 26 november AI-lezer 146). Op 26 november werd de inbox leeggemaakt met een strenge
-- prijsregel (implementatieplan, "Triage Inbox leeg"): alleen een prijs per camperplek per nacht of all-in, niet per
-- persoon, vanaf of voor leden.
select q.source, q.decided_at::date as besloten, count(*)
  from public.updates_queue q join public.places p on p.id = q.place_id
 where q.field_changed = 'price_eur' and q.status = 'rejected' and q.new_value <> 'null'::jsonb
   and p.status = 'published' and p.merged_into is null and p.price_eur is null
 group by 1, 2 order by 2;
