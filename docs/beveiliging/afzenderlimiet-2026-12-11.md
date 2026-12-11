# Afzenderlimiet: niet te omzeilen met een vervalste header (backlog 2, R76 rest)

**Datum:** vrijdag 11 december 2026, 00:05 tot 00:20 UTC · bouwer · live database en documentatie van Vercel.

## Vraag

Sinds 8 december (R76, migratie `20261208150000_limieten_per_afzender`) tellen `track`, `submit_place` en
`create_ticket` eerst per afzender. De afzender is een hash van het adres uit `cf-connecting-ip`. Kan iemand die limiet
omzeilen door bij elk verzoek een ander adres in een header te zetten? En geldt dat ook voor de limiet van de
API-routes van de site zelf (`web/src/lib/rate-limit.ts`, die `x-forwarded-for` leest)?

## Uitkomst

Nee, in beide gevallen niet.

### Database (PostgREST achter Cloudflare)

`node web/scripts/afzender-proef.mjs` stuurt `track` acht keer naar de live database, elke keer met een andere
vervalste header, en kijkt na elke aanroep welke emmer `track:dag:ip:<hash>` in `private.rate_counter` erbij kreeg.
Tweede run (de eerste gaf hetzelfde beeld, met een andere hash omdat de uitgaande verbinding een ander adres had):

| Variant | HTTP | Emmers erbij | Goed |
|---|---|---|---|
| geen extra header | 204 | `95e565cd…` +1 | ja |
| `x-forwarded-for: 198.51.100.21` | 204 | `95e565cd…` +1 | ja |
| `x-forwarded-for: 198.51.100.22, 198.51.100.23` | 204 | `95e565cd…` +1 | ja |
| `x-real-ip: 198.51.100.24` | 204 | `95e565cd…` +1 | ja |
| `cf-connecting-ip: 198.51.100.25` | 403 (Cloudflare, "error code: 1000") | geen | ja: verzoek geweigerd |
| `true-client-ip: 198.51.100.26` | 204 | `95e565cd…` +1 | ja |
| `forwarded: for=198.51.100.27` | 204 | `95e565cd…` +1 | ja |
| alle drie tegelijk (met `cf-connecting-ip`) | 403 (Cloudflare) | geen | ja: verzoek geweigerd |

Alles wat doorkwam telde in één emmer. Een vervalste `cf-connecting-ip` bereikt de database niet eens: Cloudflare
weigert het verzoek.

**Is die emmer echt het adres van de afzender?** Drie keer met `curl` in één verbinding eerst
`/cdn-cgi/trace` (het adres dat Cloudflare ziet) en daarna `track` met een vervalste `x-forwarded-for: 198.51.100.40`.
Daarna de hash met de hand nagerekend met het zout van vandaag:

| Adres volgens Cloudflare | Nieuwe emmer | Hash van dat adres |
|---|---|---|
| 160.79.106.144 | `592680e6…` | `592680e6…` |
| 160.79.106.147 | `af783549…` | `af783549…` |
| 160.79.106.150 | `580c9c12…` | `580c9c12…` |

Drie van drie gelijk: de emmer hoort bij het adres dat Cloudflare ziet, niet bij de vervalste header. Daarmee is ook
de open controle uit LANCERING C.4 ("met `rate_counter` nog controleren dat de header aankomt") gedaan. Het zijn
adressen van de meetomgeving (cloud), niet van een bezoeker.

De proefregels in `public.events` (pad `/r76-proef`, 6 + 6 + 3) zijn direct daarna gewist; de tellers in
`rate_counter` verdwijnen na twee dagen vanzelf.

### API-routes van de site (Vercel)

`rateLimited()` neemt het eerste adres uit `x-forwarded-for`. Vercel overschrijft die header met het echte adres en
geeft een adres dat de bezoeker zelf meestuurt niet door ([Vercel, Request headers](https://vercel.com/docs/headers/request-headers):
"we currently overwrite the X-Forwarded-For header and do not forward external IPs. This restriction is in place to
prevent IP spoofing"). Alleen met een eigen proxy vóór Vercel (of Trusted Proxy, Enterprise) zou dat anders zijn; dat
staat nu als regel in `rate-limit.ts`. Niet live gemeten: de teller zit per serverinstantie in het geheugen, dus een
meting met een reeks verzoeken zegt op Vercel weinig en belast productie voor niets.

## Wat erbij kwam

- `web/scripts/afzender-proef.mjs`: de meting hierboven, te herhalen (bijvoorbeeld na de overstap naar het eigen
  domein of een andere opzet bij Supabase). Exitcode 1 als een vervalste header in een andere emmer belandt.
- `web/tests/rate-limit.test.ts`: limiet en 429, eerste adres uit de lijst, `x-real-ip` telt niet naast
  `x-forwarded-for`, eigen teller per adres en per scope, plus de rekenregels van het proefscript.
- `web/supabase/tests/herbouw/08_limieten_per_afzender.test.sql`: een vervalste `x-forwarded-for` (los en als lijst),
  `true-client-ip` en `forwarded` naast `cf-connecting-ip` veranderen de hash niet. Dezelfde controles liepen ook op de
  live functie (`private.client_hash()`, zonder schrijven): geslaagd.

Geen wijziging aan een functie, migratie of rechten.
