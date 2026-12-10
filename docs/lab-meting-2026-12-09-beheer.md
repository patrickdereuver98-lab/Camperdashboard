# Lab-meting beheer, 9 december 2026 (A8, backlog 24)

**Vraag:** hoe vaak haalt het beheer `admin_dashboard()` op per paginalading, en verandert A8 (één gedeelde provider in
de shell) iets aan LCP en TBT op een telefoonscherm?

**Opzet:** productiebuild (`VRIJSTAAN_OFFLINE=1 npm run build`, `next start`), Chromium zonder netwerkbeperking,
venster 390 × 844. Supabase nagemaakt met 300 ms vertraging per verzoek (ingelogde beheerder op aal2, dashboard met
twee wachtrijen). Per pad vijf ladingen, mediaan. TBT = som van long tasks boven 50 ms tot 3 s na het laden. Script:
[`web/scripts/meet-beheer-a8.mjs`](../web/scripts/meet-beheer-a8.mjs) (`node web/scripts/meet-beheer-a8.mjs <basis-url> <label>`,
vanuit `web/`). "Voor" is `origin/acceptatie` op 9 december 21:00 (na T3), "na" is de A8-branch.

| Pad | `admin_dashboard` per lading | LCP (mediaan) | TBT (mediaan) |
|---|---|---|---|
| `/admin` voor | 2 | 960 ms | 0 ms |
| `/admin` na | 1 | 968 ms | 0 ms |
| `/admin/reviews` voor | 2 | 648 ms | 0 ms |
| `/admin/reviews` na | 1 | 656 ms | 0 ms |

**Lezing:** de helft minder aanroepen van de zwaarste beheer-RPC, op elke pagina. LCP en TBT veranderen niet (verschil
8 ms, binnen de ruis): de twee aanroepen liepen al gelijktijdig, dus de winst zit in de database (één keer
rekenen in plaats van twee) en niet in de laadtijd. Geen zijwaarts scrollen op 390 px (`admin-overzicht.spec.ts`).

**Grens:** gemeten in een container, niet op een vaste machine (zie [lab-meting 8 december](lab-meting-2026-12-08.md)).
De absolute tijden zeggen weinig; de vergelijking voor en na wel, omdat beide op dezelfde machine na elkaar liepen.
