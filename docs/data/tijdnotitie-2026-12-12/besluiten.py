"""Backlog 79 (12 december 2026): tijdnotities (times_note) die een andere tijd noemen dan de vertrektijd, per plek
naast de bewaarde paginatekst (private.page_texts) gelegd. Maakt correcties.sql. Verslag: ../tijdnotitie-2026-12-12.md.

Gebruik: python3 besluiten.py > correcties.sql            (uitvoeren)
         python3 besluiten.py --droog > droog.sql         (zelfde wijzigingen in een DO-blok dat eindigt met een fout,
                                                           zodat alles terugrolt; de fout meldt de telling)
         python3 besluiten.py --toets teksten.json        (controleert lokaal dat elk citaat letterlijk in de tekst staat)

Regel voor de lijst: gepubliceerd, vertrekregel "vast" met een tijd, en de notitie noemt wel tijden maar niet de
vertrektijd (64 plekken op 12 december 14:05 UTC). Per plek: de nieuwe notitie is een letterlijk citaat uit de
bewaarde tekst (witruimte samengevoegd) dat de vertrektijd van een kampeer- of camperplaats noemt. Een tijd wordt
alleen veranderd als de tekst een andere tijd voor de kampeerplaats geeft (1 plek). Wat niet te beslissen is, blijft
staan (OVER). Elk aangeraakt veld komt in sources.beheer (R61): een volgende lezing wordt een voorstel.
"""
import json
import re
import sys

# slug, vertrektijd nu, nieuwe vertrektijd (None = ongewijzigd), nieuwe notitie (letterlijk citaat), reden
B = [
    ("alberthoeve-wateren", "11:00", None, "Op de dag van vertrek vragen wij u om uiterlijk 11:00 uur de plaats verlaten te hebben",
     "oude notitie ging over de aankomsttijd"),
    ("hoeve-de-ploeg-maastricht", "11:00", None, "Vertrek tijd is om 11:00 uur", "oude notitie ging over late aankomst"),
    ("heetveld-sint-jansklooster", "11:00", None, "Hoe laat moet ik uitchecken? Voor kampeerplekken is dat 11:00 uur, voor de glampingtent 10:00 uur",
     "oude notitie ging over inchecken"),
    ("camping-de-hoogenkamp-dalfsen", "12:00", None, "Op de dag van vertrek vragen wij u om voor 12:00 te vertrekken",
     "oude notitie was de tariefregel voor kampeerders op doorreis (vertrek voor 10:00)"),
    ("de-noetselerberg-nijverdal", "11:00", None,
     "Wat zijn de aankomst- en vertrektijden als ik kom kamperen? Aankomst is vanaf 13.00 uur en vertrek voor 11.00 uur",
     "oude notitie (10:00) gold voor een gehuurde accommodatie"),
    ("de-visser-middelburg", "11:00", None, "aankomst tussen 14.00 – 15.30 uur en vertrek voor 11.00 uur",
     "oude notitie (10:00) staat bij de prijzen van de huuraccommodatie; 11:00 bij de kampeerplaats"),
    ("camping-alkenhaer-appelscha", "12:00", None, "Check in vanaf 14:00 uur Check out tot 12:00 uur",
     "12:00 staat bij de camperplaatsen, 10:00 bij de kampeerplaatsen; VrijStaan gaat over campers"),
    ("camping-de-watertoren-landgraaf", "11:00", None, "Inchecken : vanaf 13:00 uur Uitchecken : vóór 11:00 uur op de dag van vertrek",
     "oude notitie (12:00) ging over overnachtende bezoekers; 10:30 is voor een accommodatie"),
    ("minicamping-de-houtwal-oldemarkt", "11:00", None, "Bij de kampeerplaatsen mag er tot 11.00 uur uitgecheckt worden",
     "oude notitie ging over inchecken; 10:30 is voor de accommodaties"),
    ("minicamping-de-hane-wilp", "12:00", None, "Vertrek a.u.b. voor 12.00 uur",
     "12:00 staat op de camperpagina; 11:30 (oude notitie) bij de tarieven voor caravan en tent"),
    ("landschapscamping-kruytenburg-tholen", "12:00", None, "Aankomstdag vanaf 13.30 uur inchecken Vertrekdag tot 12.00 uur dag uitchecken",
     "oude notitie (vrijdag voor 10 uur) gold voor de chaletverhuur"),
    ("landal-esonstad-anjum", "12:00", None, "Vanaf 13.00 uur kun je aankomen op je kampeerplaats. Op de vertrekdag vragen we je om de plaats weer vóór 12.00 uur vrij te maken",
     "oude notitie (10:30) is de algemene uitchecktijd van de keten voor accommodaties"),
    ("camping-glamping-morskershoeve-winterswijk", "11:00", None, "Inchecken vanaf 14.00 uur en uitchecken voor 11.00 uur",
     "oude notitie (10:00) gold voor de safaritent en het appartement"),
    ("verblijf-bij-hygge-bergeyk", "11:00", None, "Op de laatste dag zwaaien we je om uiterlijk 11.00 uur weer uit",
     "oude notitie ging over aankomen"),
    ("vakantiepark-koningshof-rijnsburg", "11:00", None, "Tot 11.00 uur kunt u uitchecken van de kampeerplaats",
     "oude notitie (12:00) ging over de faciliteiten op de vertrekdag"),
    ("urbancamperspot-amsterdam-haarlem-haarlem", "10:00", None, "Check-in vanaf 11.00 uur Check-out tot 10.00 uur",
     "het informatieblok van de camperplaats zegt 10:00; de oude notitie (12:00) komt uit artikel 6.1 van de voorwaarden"),
    ("molecaten-park-de-agnietenberg-zwolle", "11:00", None, "Uiterlijk voor 11:00 uur dien je jouw camper- of kampeerplaats vrij te maken",
     "oude notitie ging over aankomen"),
    ("camping-duin-en-strand-scharendijke", "12:00", None, "Ik heb een kampeerplaats geboekt, vanaf hoe laat kan ik in- en uitchecken? Inchecken is mogelijk vanaf 14:00u Uitchecken is voor 12:00u",
     "oude notitie (11:00) gold voor een verhuuraccommodatie"),
    ("camping-batenstein-woerden", "11:00", None, "Check-in van 14.00 uur tot 18.00 uur Check-out van 9.00 uur tot 11.00 uur",
     "oude notitie ging alleen over inchecken"),
    ("tussen-wad-en-strand-ballum", "11:00", None, "De incheck voor de camping is vanaf 14:00 uur tot 22:00. De uitcheck is om 11:00",
     "oude notitie (10:00) komt uit de algemene voorwaarden"),
    ("de-veldzijde-losser", "11:00", None, "Camping aankomst- en vertrektijd? Vanaf 13:30 uur en vertrektijd voor 11:00 uur",
     "oude notitie (10:00) gold voor de vakantiehuisjes"),
    ("weilust-den-burg", "12:00", None, "Uitchecken voor 12.00 uur (safaritenten 11.00 uur)",
     "oude notitie noemde de tijd van de safaritenten"),
    ("camperpark-hof-van-grolloo-grolloo", "12:00", None, "Uitchecken dient vóór 12:00 uur te gebeuren",
     "oude notitie ging alleen over inchecken"),
    ("camping-dishoek-vlissingen", "11:00", None, "Inchecken vanaf 13:00 uur Uitchecken tot 11:00 uur",
     "oude notitie (10:30) en de 12:00 op dezelfde pagina zijn algemene teksten van de keten"),
    ("camping-waddenzee-den-oever", "11:00", None, "Zou je voor 11.00 uur de kampeerplaats willen verlaten?",
     "oude notitie (10:00) gold voor de verhuuraccommodaties"),
    ("de-holterberg-holten", "11:00", None, "Kampeerplaatsen en trekkershutten: aankomst vanaf 13.00 uur, vertrek voor 11.00 uur",
     "oude notitie (10:00) gold voor de verhuurcaravans"),
    ("het-waterhoentje-sint-jansklooster", "11:00", None, "Aankomst na 12.00 – vertrek voor 11.00 (daarna gaat het tarief voor een nieuwe dag in)",
     "oude notitie (10:00) gold voor wandelaars en fietsers met een tent"),
    ("mini-camping-de-bark-brielle", "12:00", None, "Vertrek voor 12.00 uur", "oude notitie ging over aankomen"),
    ("camping-t-hoge-zand-sirjansland", "12:00", None, "Op uw vertrekdatum moet de kampeerplaats voor 12.00 uur leeg en schoon zijn",
     "oude notitie ging over aankomen"),
    ("waleuk-waalwijk", "12:00", None, "Kampeerplaats SVR mini-camping Aankomst vanaf 13.00 uur - vertrek tot 12.00 uur de volgende dag!",
     "oude notitie ging over aankomen"),
    ("de-kleine-wereld-haren", "12:00", None, "Je kan tot 12:00 uur op je kampeerplek blijven. De uitcheck tijd voor de huisjes is maximaal 11:00 uur",
     "oude notitie (11:00) gold voor de huisjes"),
    ("de-portlander-nieuw-heeten", "12:00", "11:00", "Op de dag van vertrek vragen we je om uiterlijk 11:00 uur uit te checken",
     "de 12:00 uit het voorstel van 21 november staat niet meer in de tekst; de site noemt nu 11:00 (en de oude notitie ook)"),
    ("minicamping-de-kuunderthoeve-bakel", "11:00", None, "Vertrek voor 11.00 uur. Indien u na 11.00 uur vertrekt",
     "oude notitie ging over aankomen"),
    ("de-kuunderthoeve-helmond", "11:00", None, "Vertrek voor 11.00 uur. Indien u na 11.00 uur vertrekt",
     "oude notitie ging over aankomen"),
    ("aan-de-groene-papegaai-hoogerheide", "12:00", None, "Vertrek is voor 12.00 uur, eventueel later vertrek (uiterlijk 18.00 uur) is op aanvraag mogelijk tegen een meerprijs",
     "oude notitie ging over afrekenen op de ochtend van vertrek"),
    ("de-graspol-sint-oedenrode", "11:30", None, "Inchecken is mogelijk vanaf 13.00 uur en uitchecken dient voor 11.30 uur plaats te vinden",
     "oude notitie ging over de toeslag voor laat vertrek"),
    ("camperplaats-midwolda-midwolda", "12:00", None, "Uitrijden kan tot 12 uur", "oude notitie ging over aanmelden"),
    ("camperplaats-blauwestad-winschoten", "12:00", None, "Uitrijden kan tot 12 uur", "oude notitie ging over aanmelden"),
    ("de-botkoel-puth", "12:00", None, "Bij vertrek na 12.00 uur wordt er een halve dag extra in rekening gebracht",
     "oude notitie ging over inchecken; de site noemt de tijd alleen via de toeslag"),
    ("minicamping-de-kei-lichtenvoorde", "11:30", None, "Vertrek: het is handig als je rond 11.30 uur het terrein verlaat",
     "oude notitie (11:00) gold voor de vakantiewoning"),
    ("de-grensheuvel-noorbeek", "11:00", None, "Aankomsttijd op de camping is vanaf 14.00 uur en vertrektijd voor 11.00 uur",
     "oude notitie was een regel uit de tarieflijst"),
    ("de-rijnstrangen-aerdt", "11:00", None, "Inchecken kan vanaf 14:00 & uitchecken tot 11:00",
     "oude notitie ging over de betaalde Relax-tijden"),
    ("domein-groot-besselink-almen", "11:00", None, "Campingplaatsen: uiterlijk 11:00 uur",
     "oude notitie ging over laat aankomen; 10:00 is voor de vakantiehuisjes"),
    ("landgoedcamping-nienoord-leek", "11:00", None, "U kunt tot 11.00 uur gebruik maken van uw kampeerplaats of accommodatie",
     "oude notitie ging over aankomen"),
    ("de-boschtuin-cranendonck", "11:00", None, "Check in vanaf 12.00uur, Check out tot 11.00uur",
     "oude notitie ging over de toeslag voor vroeg komen of laat gaan"),
    ("brockhausen-stokkum", "12:00", None, "U wordt verzocht om voor 12:00 uur af te rekenen en uw plaats te verlaten",
     "oude notitie ging alleen over inchecken"),
    ("camping-colmont-voerendaal", "11:00", None, "Om 11.00 uur dient u de kampeerplaats schoon achter te laten",
     "oude notitie ging over aankomen"),
    ("camping-de-wapenberg-ugchelen", "11:30", None, "Vertrek: U dient om 11:30 uur van de plek af te zijn",
     "oude notitie ging over aankomen"),
    ("munnickenheide-hoge-vucht", "10:30", None, "Uitchecken voor kamperen is tot maximaal 10:30",
     "oude notitie ging over inchecken; 11:00 is voor de accommodatie"),
    ("molecaten-park-kuierpad-wezuperbrug", "11:00", None, "Uiterlijk voor 11:00 uur dien je jouw camper- of kampeerplaats vrij te maken",
     "oude notitie ging over aankomen"),
    ("mooidal-boutique-park-meerssen", "11:00", None, "Hoe laat is de check out? De uitcheck-tijd is om uiterlijk 11.00 uur",
     "oude notitie ging over aankomen in een accommodatie"),
    ("nij-wybranda-makkum", "12:00", None, "Aankomst gasten camping: na 13.00 uur. Vertrek: voor 12.00 uur",
     "oude notitie (10:00) gold voor de appartementen"),
    ("camping-landgoed-molecaten-hattem", "11:00", None, "Uiterlijk voor 11:00 uur dien je jouw camper- of kampeerplaats vrij te maken",
     "oude notitie ging over aankomen"),
    ("camping-dwingelderhof-dwingeloo", "12:00", None, "U bent vanaf 12 uur welkom en dient op de laatste dag vóór 12 uur vertrokken te zijn",
     "oude notitie ging over vroeg vertrekken en afrekenen"),
    ("lan-mar-heeg", "12:00", None, "Aankomst na 13:30 uur, vertrek voor 12:00 uur, ook als u een boot bij ons heeft gehuurd",
     "oude notitie (10:30) gold voor de chalets"),
]

# Niet te beslissen uit de bewaarde tekst: ongewijzigd (zie het verslag)
OVER = {
    "europarcs-maasduinen-belfeld": "de tekst noemt alleen 'Check-out Accommodaties: uitchecken vóór 10.00 uur'; geen tijd voor een kampeerplaats",
    "vakantiepark-hunzedal-borger": "algemene tekst van de keten ('Meestal moet je het verblijf om 10.00 uur hebben verlaten'); de zin over kampeerplaatsen uit de oude notitie staat niet meer in de tekst",
    "roompot-kamperland": "zelfde algemene tekst van de keten als Hunzedal; de tijd per park staat op de Parkinfo-pagina, die niet bewaard is",
    "hoeve-heikant-bladel": "de nieuwe tekst (12 december, 2.485 tekens) noemt geen vertrektijd meer",
    "vakantiepark-de-sikkenberg-onstwedde": "de nieuwe tekst noemt alleen 'Laat vertrek Pinksteren (tot 19.00 ipv 10.00)'",
    "okkernoot-swolgen": "alleen 'Net als bij vertrek na 12.00u' in de tekst; de oude notitie (11:00) staat er niet meer in",
    "camping-otterberg-wijster": "wacht op Patrick (T5, #339): geen kampeerplaats op de site",
    "camperplaats-heusden-heusden": "twee pagina's: 12:00 en 13:00 (T5, #339)",
    "t-zwammetje-gennep": "geen vertrekzin in de bewaarde tekst; vertrekcontrole 'bevestigd' met slot (T5, #339)",
}

def lit(s):
    return "null" if s is None else "'" + s.replace("'", "''") + "'"


def norm(s):
    return re.sub(r"\s+", " ", s)


def updates():
    out = []
    for slug, was, nieuw, noot, _ in B:
        velden = ["times_note"] + (["checkout_until"] if nieuw else [])
        sets = [f"times_note = {lit(noot)}"] + ([f"checkout_until = {lit(nieuw)}"] if nieuw else [])
        out.append(
            "  if not exists (select 1 from public.places p join private.page_texts t on t.place_id = p.id\n"
            f"    where p.slug = {lit(slug)} and p.departure = 'vast' and p.checkout_until = {lit(was)}\n"
            f"      and position({lit(noot)} in regexp_replace(t.text, '\\s+', ' ', 'g')) > 0)\n"
            f"  then raise exception 'citaat of oude waarde ontbreekt: {slug}'; end if;\n"
            f"  update public.places p set {', '.join(sets)}, sources = pg_temp.slot(p.sources, array[{', '.join(lit(v) for v in velden)}])\n"
            f"  where p.slug = {lit(slug)} and p.checkout_until = {lit(was)};\n"
            "  get diagnostics n = row_count; if n <> 1 then raise exception 'geen of meer rijen: %', " + lit(slug) + "; end if;\n"
        )
    return out


def main():
    if len(sys.argv) > 2 and sys.argv[1] == "--toets":
        teksten = {}
        for t in json.load(open(sys.argv[2])):
            teksten.setdefault(t["slug"], []).append(norm(t["text"]))
        fout = 0
        for slug, _, _, noot, _ in B:
            if not any(noot in x for x in teksten.get(slug, [])):
                print("NIET GEVONDEN:", slug, "|", noot)
                fout += 1
        print(f"{len(B)} citaten, {fout} niet gevonden")
        sys.exit(1 if fout else 0)
    droog = "--droog" in sys.argv
    slugs = ", ".join(lit(s) for s, *_ in B)
    print("-- Backlog 79 (12 december 2026): verouderde tijdnotities, gemaakt door besluiten.py. Elke update controleert dat")
    print("-- het citaat letterlijk in de bewaarde tekst staat en dat de oude tijd er nog staat. Elk aangeraakt veld krijgt een")
    print("-- slot in sources.beheer (R61). De vertrekcontrole wordt na de update teruggezet zoals hij was (de trigger")
    print("-- places_before_write leegt hem als de notitie verandert; beheer keek alleen naar de notitie, backlog 75).")
    print("-- Back-up: private.b79_tijdnotitie_20261212. EENMALIG uitgevoerd op 12 december 2026; niet opnieuw draaien.")
    print("-- Terugzetten:")
    print("--   update public.places p set checkout_until = b.checkout_until, times_note = b.times_note, sources = b.sources")
    print("--     from private.b79_tijdnotitie_20261212 b where p.id = b.id;")
    print("--   daarna apart (de trigger leegt de controle in dezelfde update): update public.places p set")
    print("--     departure_check = b.departure_check, departure_checked_at = b.departure_checked_at,")
    print("--     departure_checked_by = b.departure_checked_by from private.b79_tijdnotitie_20261212 b where p.id = b.id;")
    print("begin;")
    if not droog:
        print("create table private.b79_tijdnotitie_20261212 as")
        print("  select id, slug, status, departure, checkout_until, times_note, departure_check, departure_checked_at,")
        print(f"    departure_checked_by, sources, now() as bewaard_op from public.places where slug in ({slugs});")
        print("alter table private.b79_tijdnotitie_20261212 enable row level security;")
        print("revoke all on private.b79_tijdnotitie_20261212 from anon, authenticated;")
    print("create or replace function pg_temp.slot(s jsonb, velden text[]) returns jsonb language sql as $$")
    print("  select jsonb_set(coalesce(s, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x order by x) from (")
    print("    select jsonb_array_elements_text(coalesce(s->'beheer', '[]'::jsonb)) x union select unnest(velden)) y))")
    print("$$;")
    print("do $$ declare n int; voor int; na int; begin")
    print("  select count(*) into voor from public.places where status = 'published';")
    print("".join(updates()), end="")
    if not droog:
        print("  update public.places p set departure_check = b.departure_check, departure_checked_at = b.departure_checked_at,")
        print("    departure_checked_by = b.departure_checked_by from private.b79_tijdnotitie_20261212 b")
        print("  where p.id = b.id and b.departure_checked_at is not null and p.departure_checked_at is null;")
    print("  select count(*) into na from public.places where status = 'published';")
    if droog:
        print(f"  raise exception 'DROOG: % plekken bijgewerkt, gepubliceerd voor % na %', {len(B)}, voor, na;")
    else:
        print("  raise notice 'gepubliceerd voor % na %', voor, na;")
    print("end $$;")
    print(f"select slug, status, checkout_until, times_note, departure_check from public.places where slug in ({slugs}) order by slug;")
    print("commit;")


main()
