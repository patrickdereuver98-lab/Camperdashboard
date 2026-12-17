# Overzicht voor een sessie die VrijStaan gaat herontwerpen

Gegeven aan een nieuwe sessie. Lees dit eerst en daarna de bronnen onderaan. Stand: 17 december 2026.

## 1. Wat VrijStaan is

Nederlandse camperplaatsengids (Next.js 16 in `web/`, Supabase, Vercel). Livegang is **1 januari 2027**. Zaterdag
**19 december** is de bevriezing: daarna alleen fixes. Een herontwerp moet dus klein, veilig en omkeerbaar zijn.

## 2. Vaste regels (staan vast, ook bij een herontwerp)

- Vertrektijd is het kernfeit en staat altijd prominent.
- Nooit data verzinnen: onbekend blijft leeg.
- Prijzen altijd met alle toeslagen.
- Mobiel eerst, Nederlands eerst, geen tracking van derden.
- Thema "natuur & vrijheid" (`docs/specs/04-ui-ux-brief.md`) staat vast.
- Minimaal 16 px tekst en tikdoelen van 44 px. Kleur betekent iets (stijlgids §3).
- De stijlgids en de skill `vrijstaan-stijl` gaan voor bij elk conflict met een andere skill.

## 3. Welke skills te gebruiken

**Leidend**
- `vrijstaan-stijl` en `docs/stijlgids.md`: huisstijl, teksten, uiterlijk.

**Voor dashboards en data**
- `dataviz`: grafieken, tegels en indeling. Het beheer volgt de "dataviz-regels" (aanwijzen, pijltjestoetsen, "Als tabel").
- `frontend-a11y`: toetsenbord, labels, focus.
- `vercel-react-best-practices`: snelheid van React en Next.js.
- `web-design-guidelines`: controle van UI-code.
- `ui-ux-pro-max`: naslag met stijlen, paletten en UX-regels (`python3 .claude/skills/ui-ux-pro-max/scripts/search.py "<term>" --domain ux`).

**Beschikbaar, nog niet gebruikt (aanbevolen voor een herontwerpronde)**
- `design:design-critique`: gestructureerde feedback op een scherm of screenshot. Eerst inzetten.
- `design:accessibility-review`: WCAG 2.1 AA, vooral contrast en tikdoelen. Aanvulling op axe.
- `design:design-system`: inconsistenties en hardgecodeerde waarden in de gedeelde bouwstenen.
- `design:ux-copy`: lege staten, foutmeldingen, knopteksten.
- `artifact-emulator`: een pagina zien zoals de gebruiker.

**Naslag, niet voor het beheer**
- `design-taste-frontend`, `minimalist-ui`, `high-end-visual-design`, `redesign-existing-projects`: bedoeld voor
  landingspagina's. Ze willen kleuren en afstanden veranderen die bij ons vastliggen. Alleen als idee gebruiken.

## 4. Werkwijze (CLAUDE.md)

- Lees de zes documenten in `docs/specs/` en meld tegenstrijdigheden voor je bouwt; noteer ze in `docs/specs/README.md`.
- Werk docs bij in dezelfde commit als de code.
- Werk vanaf `origin/acceptatie`, nooit `main`. Branch `claude/<onderwerp>`, draft-PR naar `acceptatie`; de bewaker merget.
- Hoogstens 800 gewijzigde regels per PR.
- Controleer voor een push: `cd web && npm run check && npm test && VRIJSTAAN_OFFLINE=1 npm run build`.
- Raak `.github/workflows` en `.claude/settings.json` niet aan.
- Zichtbare tekst: Nederlands, volgens de stijlgids.

## 5. Stand van het beheerdashboard

Werkstroom A (de startpagina in zones, Updates-zone met GitHub, Support, Instellingen, Logs, Mission Control) is
**gemerged**. Axe is groen op 20 beheerroutes (128 van 128 met inhoud). Wat nog openstaat staat in
`docs/admin-redesign.md`. Fase 7 (rollen) vervalt tot na 1 januari. Het beheer heeft een
eigen set bouwstenen (`Loading`, `Empty`, `DashboardProvider` in `ui.tsx`): gebruik die en voeg geen nieuwe stijl toe.

## 6. Bronnen om te lezen

1. `CLAUDE.md` (werkwijze en vaste regels)
2. `docs/stijlgids.md` en `.claude/skills/vrijstaan-stijl`
3. `docs/specs/04-ui-ux-brief.md` en `docs/specs/03-app-flow.md`
4. `docs/admin-redesign.md` (stand per fase)
5. `docs/LANCERING.md` (wat vóór 1 januari af moet)
6. `.claude/skills/BRONNEN.md` (herkomst en voorrang van de skills)

## 7. Voorstel voor de eerste stap

Een kritische ronde op de beheerstartpagina met `design:design-critique` en `design:accessibility-review`, met een
lijst van kleine, omkeerbare verbeteringen. Zet die als taken in `docs/backlog.md`. Bouw pas na akkoord, en alleen
wat vóór zaterdag 19 december af kan.
