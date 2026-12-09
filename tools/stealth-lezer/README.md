# Stealth-lezer

Leest websites van plekken die de gewone scraper niet of nauwelijks kon lezen, met
[Scrapling](https://github.com/D4Vinci/Scrapling) in stealth-modus (besluit eigenaar 25 oktober 2026,
[bronnenbeleid §3a](../../docs/bronnenbeleid.md)).

## Hoe het werkt

1. `private.enqueue_stealth` (cron `stealth-enqueue`, dagelijks 05:23) zet plekken in `private.stealth_queue`, in deze
   volgorde: onleesbaar (`website_error`), weinig gegevens (minder dan 3 velden), zonder prijs of vertrektijd, en
   herlezen na 30 dagen.
2. De workflow `Stealth-lezer` draait acht lezers tegelijk, elk op een vast deel van de hosts (`STEALTH_SHARD`, zodat
   er per host maar één lezer is), 45 minuten lang, en een aparte job start daarna altijd de volgende run zolang de wachtrij niet leeg
   is (GitHub slaat geplande runs bij openbare repositories vaak over; het uurrooster blijft als vangnet). `lezer.py` vraagt plekken op (`stealth_batch`), haalt de
   startpagina op met een echte browser die Cloudflare-controles oplost, en vraagt de pipeline welke subpagina's
   (`stealth_plan`, `stealth_deeper`). Die keuze is dezelfde als bij de gewone scraper (`pages.ts`).
3. `stealth_apply` leest alles uit met de gewone extractor en schrijft via `apply_stealth` → `apply_scrape`. Beheer gaat
   voor, en bij een haperende site wordt niets gewist: een pagina met 403, 5xx of een andere fout (niet 404/410) en een
   mislukte PDF tellen als mislukt (`failed`).
4. Wat de lezer vond staat in `places.sources.stealth`. Zolang dat zonder fout is, plant de gewone scraper de plek
   niet meer in.
5. Een run is rood (exitcode 1) als een fout niet in de pipeline vastgelegd kon worden (sleutel of OIDC stuk), of
   als elke gelezen plek faalde en dat er minstens vijf waren (`MIN_PLEKKEN_VOOR_ROOD`). Een shard die maar een paar
   onbereikbare sites kreeg blijft groen, met een waarschuwing in de samenvatting van de run: die fouten staan per plek
   in de pipeline (R72, backlog 22). Bekend risico: krijgt elke shard minder dan vijf plekken (kleine wachtrij), dan
   blijft ook een kapotte lezer groen; let dan op die waarschuwingen.

## Grenzen (bronnenbeleid §3a)

- Hoogstens 1 verzoek per 5 seconden per host, startpagina plus 7 subpagina's en 2 PDF's per site.
- Geen inlogpagina's: een adres als `/inloggen` of een pagina met een wachtwoordveld en weinig tekst slaat hij over.
- Bij 429 stopt hij met de plek; de wachtrij probeert het na een uur opnieuw, hoogstens drie keer.
- `robots.txt` wordt gelezen en vastgelegd (`sources.stealth.robots_disallows`), maar niet gevolgd.
- Vraagt een eigenaar te stoppen: `select public.apply_stealth('<place_id>', '{}', 'geblokkeerd: <reden>')`. Dan
  leest geen enkele lezer de plek meer.

## Aanmelden en instellen

Er hoeft geen geheim in GitHub te staan. De workflow heeft `id-token: write` en vraagt GitHub om een ondertekend
OIDC-token met publiek `vrijstaan-pipeline`. De pipeline controleert handtekening, uitgever en vervaldatum, en daarna
dat het token van `stealth-lezer.yml` op `main` van deze repository komt, gestart door het rooster of met de hand
(`stealthClaimsOk` in `stealth.ts`). Zo'n token geeft alleen toegang tot de stealth-acties, niet tot de rest van de
pipeline.

Optioneel (GitHub → Settings → Secrets and variables → Actions):

- `STEALTH_PROXIES`: proxy-adressen gescheiden door komma's. Zonder proxy's leest hij vanaf het IP van GitHub.
- `PIPELINE_KEY`: alleen nodig om de lezer buiten GitHub Actions te draaien (lokaal).

## Lokaal

```sh
pip install -r tools/stealth-lezer/requirements.txt pytest && scrapling install
python -m pytest -q tools/stealth-lezer
PIPELINE_URL=… PIPELINE_KEY=… STEALTH_MINUTES=5 python tools/stealth-lezer/lezer.py
```
