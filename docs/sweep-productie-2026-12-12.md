# Sweep en e2e tegen de publieke site (12 december 2026)

> Bouwer 08:00, taak T4 (backlog 65; LANCERING 3.1 "alles groen op de publieke site, twee dagen achter elkaar"). Doel: zien
> wat CI niet ziet, namelijk productie zelf. Alleen lezen: geen login, geen schrijfacties.

## Wat er nu kan

`E2E_BASE_URL=https://camperdashboard.vercel.app npx playwright test` draait dezelfde specs tegen een draaiende site, zonder eigen
server (`playwright.config.ts`). 18 specs met een nagemaakte inlogsessie slaan zich over met reden "E2E_BASE_URL: schrijft of
logt in" (lijst in `web/e2e/remote.ts`; `tests/e2e-remote-guard.test.ts` faalt als een nieuwe spec met `./session` ontbreekt).
De HTTP-sweep herhaalt een mislukte pagina één keer en draait tegen een echte site met twee verzoeken tegelijk.

## Uitkomst van de eerste run (08:18 UTC, `site-sweep`, 3 workers, 5,5 minuten)

| | Aantal |
|---|---|
| Tests | 134: 127 groen, 6 overgeslagen (telefoon-only HTML-test), 1 rood |
| Pagina's uit de sitemap en daarbuiten | 2.013 gecontroleerd |
| Rood | `/plek/tt-camping-stadsbroek-assen`: 0 keer `<h1>` ("Plek niet gevonden" met status 200) |
| Daarna | drie keer 200 met normale inhoud; de plek staat gepubliceerd en in de sitemap |

**Oorzaak (vermoeden, niet bewezen):** `getPlace` valt bij een storing van de databron terug op de momentopname
(`src/data/snapshot.json`: 2.186 plekken, live 2.507). Een plek die er niet in staat (321 plekken, ook deze) geeft dan
`undefined` en dus "Plek niet gevonden". Door streaming komt dat als status 200 binnen (zachte 404, backlog 33). Er staat geen
fout in `app_logs` voor dat tijdstip. Een tijdelijke 404 voor een bestaande plek kan een zoekmachine laten denken dat de pagina
weg is; zie backlog 81 voor het voorstel (liever een fout dan een 404 als de bron uitvalt en de plek niet in de momentopname staat).

## Uitkomst van de tweede en derde run (09:00 UTC): niet bruikbaar

| | Aantal |
|---|---|
| Alle specs behalve de sweep (3 workers) | 563: 140 groen, 423 overgeslagen (sessiespecs en telefoon/computer), 9 rood in 5 bestanden |
| Alleen de HTTP-sweep (1 worker) | haalde de limiet van 25 minuten niet |

Na de eerste run gaf Vercel dit IP-adres **403 met `x-vercel-mitigated: challenge`** voor elke pagina met een browser-agent
(`curl -A "Mozilla/5.0" /` gaf 403; `/api/places` zonder agent nog 200). Dat verklaart de rode regels: `bbox` en `home` zochten
`s-maxage=` in de cache-header en kregen `private, no-store` van de 403; `nearby` en `ux-audit` vonden geen plekken omdat de
pagina een controle toonde; de lange run bleef hangen. Eén rode regel is wel echt een testfout en is opgelost: `outbound`
blokkeerde ook de eigen site (`page.goto` faalde met `ERR_FAILED`). Na ongeveer 5.000 verzoeken in een uur was dit IP dus
geblokkeerd; de eerste run laat zien dat de site zelf goed laadt.

## Open

- **Tweede run herhalen vanaf een adres dat Vercel toelaat** (of na het verlopen van de blokkade): de 9 rode regels uit de
  tweede run zijn niet beoordeeld. Voorstel voor Patrick: een regel in Vercel Firewall die het adres van de GitHub-runner of het
  testadres doorlaat, of de run rustiger laten lopen (twee workers, geen herhaling binnen een uur).
- Taak 14 (LANCERING 3.1, vanaf 19 december) kan de twee dagen achter elkaar pas bewijzen als dit werkt.
