# Lab-meting van de publieke site, 8 december 2026

> **Correctie 9 december:** het script zette de cookiekeuze met versie 1 in plaats van `2026-10`, dus de cookiebalk
> stond in elke meting. De 4,0 s van zoeken was die balk. Zie [lab-meting 9 december](lab-meting-2026-12-09.md).

Doel: LANCERING 3.3 (LCP < 2,5 s, CLS < 0,1, axe 0 meldingen). Site: `https://camperdashboard.vercel.app` (productie op
`main`, na de samenvoeging van #229). Script: `web/scripts/lab-meting.mjs` (herhaalbaar).

**Opzet.** Chromium, 390 × 844 px (mobiel, aanraking), CPU 4× vertraagd, netwerk 1,6 Mbit/s met 150 ms vertraging,
cookiekeuze vooraf gezet (geen balk), 4 s na `load` gemeten, mediaan van 3 runs. LCP, CLS en lange taken
(TBT = som van (duur − 50 ms)) via PerformanceObserver; axe met de tags WCAG 2.0 en 2.1 A en AA, na de meting zonder
CPU-vertraging.

| Pagina | LCP (ms) | CLS | TBT (ms) | axe | LCP < 2,5 s |
|---|---|---|---|---|---|
| `/` | 3.196 | 0,000 | 462 | 0 meldingen | nee |
| `/zoeken` | 3.996 | 0,000 | 1.070 | 0 meldingen | nee |
| `/zonder-vertrektijd` | 2.172 | 0,000 | 1.152 | 0 meldingen | ja |
| `/dichtbij` | 1.056 | 0,000 | 286 | 0 meldingen | ja |
| `/mijn-reis` | 3.536 | 0,000 | 589 | 0 meldingen | nee |
| `/plek/aagtekerke-middelburg` | 2.948 | 0,000 | 436 | 0 meldingen | nee |

## Wat dit wel en niet zegt

- **CLS en axe zijn schoon** op alle zes pagina's. Axe vangt maar een deel van de toegankelijkheidsproblemen; het is
  geen vervanging van de test op een echte telefoon (LANCERING 3.2).
- **LCP haalt het doel op twee van zes pagina's.** Dit is een lab in een cloud-container: zowel de processor als de
  verbinding naar Vercel zijn anders dan bij de metingen van 16 en 30 november, dus vergelijk de cijfers niet
  rechtstreeks met die van toen (toen: zoeken TBT 594 ms en LCP 3,0 s; nu 1.070 ms en 3.996 ms). Het verschil kan
  evengoed uit de meetomgeving komen als uit de code. Voor een eerlijke vergelijking moet het script op dezelfde
  machine eerst op een oudere versie draaien.
- TBT is hier een eigen schatting uit lange taken, niet de TBT van Lighthouse, en heeft geen doel in de LANCERING.
- Eén plekpagina is gemeten (de eerste uit de sitemap), niet een steekproef.

## Gevolg

3.3 blijft 🔄: CLS en axe zijn aangetoond, LCP op vier pagina's nog niet in deze opzet. De volgende stap is een
meting op een vaste machine (bijvoorbeeld de CI-runner) naast een oudere versie, voordat er gerichte snelheidswerk
(backlog 7 en 8) op wordt gebouwd.
