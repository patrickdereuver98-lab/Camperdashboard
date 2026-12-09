"""B6 (backlog taak 20), 9 december 2026: per verdachte prijs het besluit, met bron en letterlijk citaat.

Uitvoer: correcties.sql (eenmalig live uitgevoerd) en de tabel in ../verdachte-prijzen-2026-12-09.md.
Gebruik: python3 besluiten.py <plekken.json>  (plekken.json = de 70 rijen van live, met price_extras en sources)

Acties: B = bevestigd (prijs klopt met de bron, eventueel toeslag per persoon aangevuld of rechtgezet),
C = gecorrigeerd, L = geleegd (bron noemt geen camperprijs, of de site was niet leesbaar).
pp = toeslag "Per persoon" die op de site verplicht per volwassene geldt; unit None = eenheid niet letterlijk genoemd.
"""
import json, sys

PPN = "per persoon per nacht"
D = {
 "op-gen-beukelskoel-ransdaal": dict(a="B", url="camping-opgenbeukelskoel.com/tarieven", cite="Camper (tot 7 meter) € 7,00 p/n; Volwassene € 8,00 pp/n (laagseizoen)"),
 "camping-buitenwereld-witteveen": dict(a="B", pp=(5.5, None), url="campingbuitenwereld.nl/tarieven-camping.html", cite="tent / caravan / camper* €7,50; (extra) persoon €5,50"),
 "de-dassenplas-lepelstraat": dict(a="B", url="dassenplas.nl/tarieven", cite="Caravan, camper, vouwwagen of tent, per nacht € 5,00; Volwassenen, per persoon € 4,25"),
 "de-ossendijk-venray": dict(a="L", drop=["Per persoon"], url="naturistenverenigingvrijuit.nl/tarieven", cite="Kamperen, per nacht € 17,75 (niet gezegd of dat per persoon of per plaats is; € 6 staat nergens)"),
 "mens-en-natuur-klundert": dict(a="L", pp=(15.0, PPN), url="mensennatuur.nl/kamperen/kampeertarieven", cite="De tarieven (per persoon per nacht): Kamperende gasten (NFN of IFN kaart verplicht) € 15,00"),
 "t-grasbroek-delden": dict(a="B", url="grasbroek.nl/tarieven", cite="Tarieven voor leden van de SVR: per persoon per nacht € 5,70; Camper € 6,90"),
 "veldhuis-blokzijl": dict(a="B", pp=(5.0, PPN), drop=["Extra persoon"], url="rabbinge.nl/onze-tarieven", cite="Prijzen per nacht per persoon: Persoon € 5,00; Caravan, camper € 6,00 (de toeslag 'extra persoon € 24' was de prijs voor 2 personen)"),
 "camping-de-veldboom-oudega": dict(a="B", pp=(8.5, None), drop=["Extra persoon"], url="ageveldboom.nl/prijslijst-mini-camping", cite="per persoon inclusief douche € 8,50; camper € 6,50 ('extra persoon € 11' hoort bij het natuurhuis)"),
 "bessenhof-reeuwijk": dict(a="L", pp=(15.0, PPN), url="zhlb.nl/zhlbj4/tarieven", cite="Kampeertarieven zijn inclusief kampeerplaats, kosten zijn per persoon, per nacht. Kampeerbijdrage volwassenen € 15,- (€ 7,50 was elektra)"),
 "kleine-camping-de-duin-blokzijl": dict(a="B", url="kleinecampingdeduin.nl/prijzen", cite="Per persoon € 8,00; Camper € 7,00 (of: caravan/camper inclusief 2 personen en elektra € 25,00)"),
 "camping-annerveenschekanaal-annerveenschekanaal": dict(a="B", url="campingannerveenschekanaal.nl/tarieven", cite="Personen vanaf 13 jaar: € 7,00; Tent/caravan/camper: € 6,00"),
 "scouting-kampeerterrein-eerde-ommen": dict(a="L", pp=(6.7, PPN), url="eerde.scouting.nl/praktisch/tarieven", cite="Niet-scouts: € 6,70 /p.p. per nacht (excl. toeristenbelasting); € 6,25 is een deel daarvan"),
 "campland-arcen-arcen": dict(a="L", note=None, extras=None, url="campland.nl", cite="Alleen pods ('Natuurpod vanaf € 70 per nacht'); geen prijs voor een kampeerplek"),
 "naturistenvereniging-heliantus-uden": dict(a="C", price=12.0, add=[{"label": "Toeristenbelasting", "amount": 2.3, "unit": PPN}], url="heliantus.nl/tarieven-en-lidmaatschap", cite="Leden betalen € 6,- per nacht per kampeerplaats. NFN gasten betalen € 12,- per nacht per kampeerplaats, exclusief € 2,30 toeristenbelasting p.p.p.n."),
 "landschapscamping-t-lentinck-brummen": dict(a="B", pp=(7.42, PPN), url="lentinck.nl/?page_id=12", cite="Overnachtingstarieven 2026: persoon € 7,42; plaats € 7,00"),
 "de-duunnen-hierden": dict(a="B", pp=(7.5, PPN), drop=["Extra persoon"], url="minicampingdeduunnen.nl/tarieven", cite="overnachting €7,50 p.p.p.n.; camper € 5,00"),
 "de-stjelp-oudega": dict(a="L", url="camping-de-stjelp.nl", cite="Site niet bereikbaar op 9 december (https geen verbinding, http 503)"),
 "zwanenburg-burdaard": dict(a="B", url="campingzwanenburg.nl/tarieven", cite="Volwassene € 4,50; Camper/caravan/grote tent € 5,00"),
 "molenhof-emmer-compascuum": dict(a="B", pp=(6.0, PPN), url="minicampingmolenhof.nl/tarieven", cite="Persoon € 6,00 per nacht; Camper, caravan of tent € 5,50 per nacht"),
 "camping-adrichem-beverwijk": dict(a="B", url="camping-adrichem.nl/prijzen", cite="Prijzen per dag 2025: Volwassenen € 8; Camper/caravan € 5,50"),
 "minicamping-de-klompen-nijhuizum": dict(a="B", pp=(6.0, PPN), url="minicampingdeklompen.nl/minicamping", cite="Onze prijzen in euro's per nacht: Persoon € 6,00; Camper € 6,00"),
 "de-buitenplaats-sint-maarten": dict(a="B", url="loeigoeiezuivel.nl (prijslijst camping)", cite="Camper € 7,- per nacht; Per Volwassene € 7,50 nacht"),
 "camping-boerderij-de-schans-klundert": dict(a="L", url="camping.boerderijdeschans.nl/tarieven", cite="Alleen arrangementen ('met 2 personen 4 weken … 700 euro'); € 5 is de prijs per extra persoon per dag"),
 "de-jonkerhoeve-nijverdal": dict(a="C", price=23.0, note="inclusief 2 personen en elektra; SVR-leden € 21,00", add=[{"label": "Extra persoon", "amount": 5.0, "unit": PPN}, {"label": "Toeristenbelasting", "amount": 0.89, "unit": PPN}], url="camping-dejonkerhoeve.nl (kampeertarieven 2027, pdf)", cite="Kampeerplaats laagseizoen, niet-SVR-leden € 23,00 (SVR € 21,00); inbegrepen 2 personen, elektra; € 5 was het privé sanitair"),
 "oud-meijenhorst-maarsbergen": dict(a="B", url="campingom.nl", cite="€ 6,25 per persoon, incl. douche; € 6,00 per camper, incl. stroom"),
 "wagenvoort-leesten": dict(a="B", url="kampeerboerderijwagenvoort.nl/prijzen-2021", cite="SVR-camping: Caravan of tent € 5,50 per nacht; 12 jaar en ouder € 6,50 p.p. per nacht (camper niet apart genoemd)"),
 "de-tesseplekke-wijhe": dict(a="B", pp=(8.0, PPN), tax=True, url="tesseplekke.nl/tarieven", cite="1e 2 personen €8,00 p.p.* (*inclusief toeristenbelasting); Camper €5,00; € 1 p.p. is de toeslag voor niet-SVR-leden"),
 "de-nachtzwaluw-nieuwkoop": dict(a="L", note=None, extras=None, url="hetzwaluwnest.nl/tarieven", cite="Alleen tarieven van de groepsaccommodatie (€ 15,00 p.p.p.n. voor basisscholen); geen camperprijs"),
 "pietershoek-hilvarenbeek": dict(a="B", pp=(7.25, PPN), drop=["Per persoon"], add=[{"label": "Toeristenbelasting", "amount": 1.9, "unit": PPN}], url="pietershoek.nl/tarieven-en-kortingen", cite="Camper € 6,00 excl. elektriciteit; Overnachtingstarief Volwassenen € 7,25; gemeentelijke belastingen per persoon per nacht € 1,90"),
 "dennedune-west-terschelling": dict(a="C", price=7.5, pp=(12.5, PPN), url="dennedune.nl/prijzen-en-info", cite="Prijzen per nacht: Per persoon (13+): € 12,50; Caravan/camper: € 7,50"),
 "boerderijcamping-gieben-wilbertoord": dict(a="B", pp=(5.0, PPN), url="boerderijcampinggieben.nl/prijzen.html", cite="Prijzen per nacht: Overnachting volwassene € 5,00; Grote camper € 4,50"),
 "landgoed-de-barendonk-beers-nb": dict(a="B", pp=(7.0, PPN), add=[{"label": "Toeristenbelasting", "amount": 2.0, "unit": PPN}], url="barendonk.nl (tarieven 2026, pdf)", cite="Per persoon, per nacht 8,- / 7,-; Tent, caravan, camper 8,- / 7,- (hoog/laag); toeristenbelasting 2,-"),
 "t-amans-wilbertoord": dict(a="B", url="amans.nl/tarieven", cite="Camper p.n. € 4,50; Volwassenen vanaf 13 jaar p.n.p.p. € 7,00"),
 "boerderij-camping-kaag-kaag": dict(a="L", url="boerderijcamping-kaag-eiland.nl/mijn-werk", cite="Alleen huur van een safaritent (weekend 315 euro); geen prijs voor een eigen camper"),
 "camping-maereheerd-winsum": dict(a="B", url="campingmaereheerd.nl/?page_id=11", cite="Per persoon € 5,00 (niet-SVR € 6,00); Camper groot € 4,50"),
 "camping-alkmaar-alkmaar": dict(a="L", url="campingalkmaar.nl/accommodaties/kamperen", cite="Camperplaatsen alleen via online boeken, zonder prijs op de site; € 5 niet terug te vinden"),
 "recreatiepark-de-jerden-balk": dict(a="B", url="recreatieparkdejerden.nl (prijslijst 2026, pdf)", cite="Caravan / tent / camper basisplaats € 6,90 (hoogseizoen € 7,90); Volwassene € 6,75"),
 "tentindetuin-groningen": dict(a="L", extras=None, url="detuinindestad.nl/de-camping", cite="Alleen een huurtent ('65 per nacht & Volwassenen 10 euro p.p.p.n.'); geen prijs voor een eigen camper"),
 "zonnelust-someren": dict(a="C", price=20.0, note="inclusief 1 tot 2 personen, met NFN-jaarkaart; leden € 5,50", drop=["Per persoon"], url="zonnelust.nl/tarieven-zonnelust", cite="Plaats per nacht (incl. 1-2 personen): leden € 5,50, houders NFN-jaarkaart € 20,-; € 5,50 per persoon gold voor introducés van leden"),
 "stroaterhof-haler": dict(a="L", drop=["Per persoon"], url="straoterhof.nl/prijzen", cite="Alleen 'twee personen voor € 27,- per nacht met een auto en tent' en arrangementen; geen camperprijs"),
 "camping-den-borg-eibergen": dict(a="C", price=28.0, tax=True, note="2 personen met tent of caravan, inclusief toeristenbelasting en elektra (2 kWh per dag); 1 persoon € 18,50", url="denborg.nl/tarieven", cite="Nachttarief (inclusief toeristenbelasting en electra 2kWh per dag): 1 persoon + tent / caravan €18,50; 2 personen + tent / caravan €28,00"),
 "de-stropielekker-zaamslag": dict(a="C", price=7.0, pp=(6.0, PPN), tax=True, drop=["Toeristenbelasting"], url="destropielekker.nl/tarieven", cite="1 sep - 1 nov: personen (incl. toeristenbelasting / afvalheffing) € 6,00; camper € 7,00 (hoogseizoen € 6,50 en € 7,50); 'toeristenbelasting € 5,50' was de kinderprijs"),
 "camping-jambor-oldenzaal": dict(a="L", drop=["Per persoon"], url="camping-jambor.nl", cite="Site weigert ons (403, beveiliging van de host); niet te controleren"),
 "minicamping-t-sluisje-hoek": dict(a="B", pp=(5.0, None), url="campinghetsluisje.nl/tabel-met-prijzen", cite="Camper per nacht € 5,00; Persoon vanaf 17 jaar € 5,00"),
 "kerkemeijer-borculo": dict(a="B", url="kerkemeijer.nl/camping", cite="Per persoon per nacht €5,50; Per caravan/camper/tent per nacht €7,50"),
 "evensterk-leek": dict(a="B", pp=(7.5, PPN), tax=True, url="evensterk.nl/prijslijst", cite="Tent of caravan of camper (per nacht) 6,-; Persoon inclusief milieubelasting, toeristenbelasting (per nacht) 7,50"),
 "de-kloostermuur-noorbeek": dict(a="B", url="kloostermuur.nl", cite="Hoogseizoen: Caravan, camper of tent € 7,50; Volwassene € 7,00 (laagseizoen € 6,50)"),
 "de-esrand-sint-anthonis": dict(a="B", url="deesrand.nl/tarieven", cite="Per persoon (SVR-leden) € 5,00, niet-leden € 6,00; Camper € 6,00"),
 "minicamping-koenders-aalten": dict(a="B", pp=(6.5, PPN), drop=["Extra persoon"], url="minicamping-koenders.nl", cite="Tarieven per overnachting 2026: Per persoon inclusief douche en milieuheffing €6,50; Camper €5,75"),
 "camping-de-eikelaar-overasselt": dict(a="B", note="voor 2 personen op een verharde camperplaats (naseizoen), exclusief toeristenbelasting", drop=["Per persoon"], url="campingdeeikelaar.nl/tarieven", cite="Per nacht voor 2 pers., verharde camperplaats: voorseizoen € 24,00, hoogseizoen € 25,00, naseizoen € 23,50"),
 "camping-erve-de-weijenberg-voorst": dict(a="B", url="ervedeweijenberg.nl/tarieven", cite="Per persoon per dag €7,50; Per plaats per dag €7"),
 "camping-de-hertenweide-zorgvlied": dict(a="B", url="campingdehertenweide.nl/decamping/prijslijst", cite="Volwassen € 3,00 p.p.p.n; Camper € 7,50 p.n."),
 "camping-de-wijde-blik-garderen": dict(a="B", pp=(8.3, PPN), tax=True, url="campingdewijdeblik.nl/tarieven-toeristisch-kamperen", cite="per persoon inclusief € 1,35 toeristenbelasting € 8,30; vouwwagens / campers € 7,80"),
 "natuurkampeerterrein-twilhaar-haarle": dict(a="B", pp=(7.5, PPN), tax=True, url="campingtwilhaar.nl/tarieven.html", cite="tarieven per nacht: Persoon €7,50; Plek €7,-; 2 personen 1 nacht kost €22,-; Tarieven zijn inclusief toeristenbelasting"),
 "camping-jelly-s-hoeve-havelte": dict(a="C", price=25.5, relabel={"Per persoon": "Extra persoon"}, url="jellyshoeve.nl/kampeertarieven", cite="Kampeerplaats (incl. 2 personen, auto, caravan, camper of tent …) € 25,50; Extra persoon/logé, p.p.p.n. €5,00"),
 "natuurcamping-fazantenhof-nieuw-loosdrecht": dict(a="C", price=17.0, note="basis kampeerplaats € 12,00 plus camper € 5,00 (laagseizoen)", pp=(6.0, PPN), url="campingfazantenhof.nl/nl/tarieven", cite="Basis Kampeerplaats € 12,00 / € 15,00; Camper € 5,00; Volwassen persoon € 6,00 per nacht"),
 "fugelfrij-hichtum": dict(a="B", url="fugelfrij.com/nieuws", cite="Standplaats camper: €6,50 p.n.; Volwassen: €7,50 p.p.p.n."),
 "synneveer-oppenhuizen": dict(a="C", price=8.75, url="campingsynneveer.nl/prijslijst", cite="Tarieven per nacht: € 6,50 per persoon; € 8,75 per camper; € 5,75 per tent"),
 "strosteeg-driebergen-rijsenburg": dict(a="B", url="strosteeg.nl", cite="Personen € 5 per dag; Kampeerplek (klein/groot) € 6,- of 9,- per dag"),
 "de-weidenbos-ruinen": dict(a="B", pp=(5.5, None), url="deweidenbos.nl/tarieven-camping", cite="Tarieven kamperen 2021: 1 Persoon incl. warmwater € 5.50; Caravan / tent of camper €5.50"),
 "de-verborgen-hoek-balk": dict(a="B", pp=(7.75, PPN), tax=True, drop=["Extra persoon"], url="deverborgenhoek.nl/kamperen/tarieven", cite="Camper €7,50; persoonsgebonden met warmwater en milieuheffing en toeristenbelasting € 7,75/pp/nacht"),
 "minicamping-driehuis-reek": dict(a="B", pp=(2.5, PPN), drop=["Toeristenbelasting"], add=[{"label": "Toeristenbelasting", "amount": 0.95, "unit": PPN}], url="minicampingdriehuis.com/site4/tarieven-en-openingstijden", cite="Prijzen per overnachting: Volwassenen excl toeristenbelasting € 2,50; Camper incl milieuheffing € 7,50; Toeristenbelasting p.p.p.n. € 0,95"),
 "de-gouberville-assen": dict(a="B", pp=(6.0, PPN), drop=["Extra persoon"], url="minicampingdegouberville.nl/tarieven", cite="Prijs per persoon €6,00; Camper €7,50 (of: caravan/camper inclusief 2 pers/stroom/TB €25,70)"),
 "de-kempe-renesse": dict(a="B", url="dekempe.nl/tarieven.html", cite="Prijslijst 2026: per persoon € 10,90; caravan of camper € 7,00"),
 "camping-de-groene-halte-nieuweroord": dict(a="C", price=25.0, note="voor campers per overnachting, SVR-leden € 24,50; exclusief toeristenbelasting en stroom", url="campingdegroenehalte.nl/tarieven", cite="Voor campers: € 25,00 per overnachting (voor SVR leden € 24,50); 'Camper: € 6,50' staat onder eventuele extra kosten"),
 "camping-landgoed-den-heuvel-groesbeek": dict(a="B", pp=(9.0, PPN), tax=True, url="camping-landgoeddenheuvel.nl/kamperen", cite="1 persoon € 9,- incl toeristen belasting; Campers € 6,-; 2 personen auto/caravan/camper € 28,- per nacht"),
 "de-vogelpoel-hooghalen": dict(a="B", url="devogelpoel.nl/Tarieven", cite="Basisplaats 2 personen €12,50 + 1 grote tent, caravan of camper € 7,00; extra volwassene € 6,25"),
 "de-kleine-heerlijkheid-kropswolde": dict(a="L", drop=["Per persoon"], url="minicampingdekleineheerlijkheid.nl", cite="Geen prijzen op de site (één pagina, geen tarieven)"),
 "de-zilveren-maan-de-westereen": dict(a="B", pp=(6.5, PPN), url="zilverenmaan.nl/tarieven", cite="Kosten per overnachting: per persoon € 6,50; camper € 5,50"),
 "hessenoord-halle": dict(a="B", url="campinghessenoord.nl/tarieven", cite="Volwassenen € 9,00; Camper € 7,00"),
}

def new_extras(old, d):
    if "extras" in d: return d["extras"]
    ex = [dict(x) for x in (old or [])]
    for lab in d.get("drop", []): ex = [x for x in ex if x.get("label") != lab]
    for o, n in d.get("relabel", {}).items():
        for x in ex:
            if x.get("label") == o: x["label"] = n; x["unit"] = PPN
    if "pp" in d:
        amt, unit = d["pp"]
        ex = [x for x in ex if x.get("label") != "Per persoon"]
        e = {"label": "Per persoon", "amount": amt}
        if unit: e["unit"] = unit
        ex.append(e)
    for e in d.get("add", []):
        ex = [x for x in ex if x.get("label") != e["label"]] + [e]
    return ex or None

def q(v): return "null" if v is None else "'" + str(v).replace("'", "''") + "'"

if __name__ == "__main__":
    rows = {r["slug"]: r for r in json.load(open(sys.argv[1]))}
    assert set(rows) == set(D), (set(rows) ^ set(D))
    sql, md = [], []
    for slug, d in D.items():
        r = rows[slug]
        price = None if d["a"] == "L" else d.get("price", float(r["price_eur"]))
        sets = [f"price_eur = {('null' if price is None else price)}"]
        lock = ["price_eur"]
        ex = new_extras(r["price_extras"], d)
        if ex != r["price_extras"]:
            sets.append("price_extras = " + ("null" if ex is None else q(json.dumps(ex, ensure_ascii=False)) + "::jsonb")); lock.append("price_extras")
        if "note" in d or (d["a"] == "L" and r["price_note"]):
            sets.append(f"price_note = {q(d.get('note'))}"); lock.append("price_note")
        if d.get("tax"):
            sets.append("tourist_tax_included = true"); lock.append("tourist_tax_included")
        locks = "'" + json.dumps(lock) + "'::jsonb"
        sets.append("sources = jsonb_set(coalesce(p.sources, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x) from "
                    f"jsonb_array_elements_text(coalesce(p.sources->'beheer', '[]'::jsonb) || {locks}) x))")
        sql.append(f"-- {r['name']} ({d['a']}): {d['cite']}\nupdate public.places p set {', '.join(sets)}\nwhere p.slug = {q(slug)};")
        nieuw = "leeg" if price is None else f"€ {price:.2f}".replace(".", ",")
        was = f"€ {float(r['price_eur']):.2f}".replace(".", ",")
        md.append(f"| {r['name']} | {r['status']} | {was} | {d['a']} | {nieuw} | {d['cite']} | {d['url']} |")
    head = ("-- B6, backlog taak 20 (9 december 2026): de 70 verdachte nachtprijzen nagelopen in de bron. Verslag:\n"
            "-- docs/data/verdachte-prijzen-2026-12-09.md. Gemaakt met besluiten.py. Elk aangeraakt veld komt in sources.beheer, zodat\n"
            "-- een nieuwe lezing een voorstel in de Triage Inbox wordt (R61). Back-up: private.b6_prijzen_20261209 (terugzetten:\n"
            "-- zie correcties.sql). EENMALIG uitgevoerd op 9 december 2026; niet opnieuw draaien. Bij een volgende batch:\n"
            "-- create table zonder 'if not exists', en case jsonb_typeof(beheer) in plaats van coalesce (database-review B6).\n"
            "begin;\ncreate table if not exists private.b6_prijzen_20261209 as\n"
            "  select id, slug, status, price_eur, price_note, price_extras, tourist_tax_included, sources, now() as bewaard_op\n"
            "  from public.places where slug in (" + ", ".join(q(s) for s in D) + ");\n\n")
    open("correcties.sql", "w").write(head + "\n\n".join(sql) + "\ncommit;\n")
    open("tabel.md", "w").write("\n".join(md) + "\n")
    from collections import Counter
    print(Counter(d["a"] for d in D.values()), len(D))
