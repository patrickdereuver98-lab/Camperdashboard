# To-do van vandaag

**Datum:** woensdag 9 december 2026 · 23 dagen tot de livegang · eerste versie, handmatig gemaakt; vanaf morgen maakt de planner-run (05:43 Amsterdam) elke dag een nieuwe.

Hoe dit bestand werkt:
- De planner maakt elke ochtend de lijst uit [open-punten.md](open-punten.md) en [backlog.md](backlog.md): hoogstens 8 bouwtaken (er draaien ongeveer 16 bouwer-runs per dag, een taak per run) en de 3 hoogste punten voor Patrick. Doorgeschoven punten staan bovenaan met het aantal dagen.
- De bouwers pakken de eerste open bouwtaak. Ze zetten het nummer (T1, T2, ...) in de titel van hun PR.
- De kwaliteitscontrole van 21:29 (Amsterdam) zet af wat gemerged is op ✅ en meldt wat niet af is. De planner schuift dat de volgende ochtend door, vooraan en met een hogere voorrang. Een taak die drie dagen doorschuift krijgt een eigen reden in de lijst (te groot, geblokkeerd of fout ingeschat) en wordt opgesplitst of aan Patrick voorgelegd.
- Niets staat hier zonder bron; onbekend blijft leeg.

## Bouwtaken

- [x] **T1** (bewaker) #264 (Mijn reis sneller, deel 1) en #265 (plekkenzone) mergen als alles groen is (gemerged: #264, #265)
- [ ] **T2** (orchestrator) Doorzet naar `main` om 22:23 Amsterdam, productie-controle en daarna zoeken op productie opnieuw meten (backlog taak 8)
- [ ] **T3** (bouwer) Dependabot #227 (Next 16.5.0) mergen via `acceptatie`, met controle op `revalidateTag` (advies in `docs/advies-next-16-5-0.md`)
- [ ] **T4** (bouwer) A4: support- en inboxzone op de beheer-startpagina (backlog taak 18)
- [ ] **T5** (bouwer) A8: één aanroep van `admin_dashboard()` per paginawissel (backlog taak 24)
- [x] **T6** (bouwer) Steekproef 3 en de vier live waarden na parser 49 (backlog taak 16) (gemerged: #255; de vier waarden stonden al in pipeline v82)

## Voor Patrick (de drie belangrijkste)

- [ ] **P1** Domein `vrijstaan.nl`: van jou, en DNS naar Vercel?
- [ ] **P2** Geheimen `SUPABASE_DB_URL` en `BACKUP_PASSPHRASE` in GitHub Actions
- [ ] **P3** Bedrijfsnaam, adres, KvK en btw voor de juridische pagina's

## Onderzoek van vandaag

- [ ] **O1** Onderzoek-run van 03:17 Amsterdam (zie [onderzoek/README.md](onderzoek/README.md))
