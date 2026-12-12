"""Backlog 46b (12 december 2026): vertrektijden uit een aankomst-, huur-, tarief- of stiltezin, per plek in de bron
nagelopen. Maakt correcties.sql. Verslag: ../vertrek-ai-citaten-2026-12-12.md.

Gebruik: python3 besluiten.py > correcties.sql        (uitvoeren)
         python3 besluiten.py --droog > droog.sql     (zelfde wijzigingen in een DO-blok dat eindigt met een fout,
                                                       zodat alles terugrolt; de fout meldt de telling)

Per plek: de waarde nu, het besluit en het citaat van de eigen site (private.page_texts, gelezen op 12 december; bij
De Altena, De Pallegarste en Wilgenheerd ook de live pagina). Leeg (None) waar de site voor een gewone plaats geen tijd
noemt: onbekend blijft leeg. Elk aangeraakt veld komt in sources.beheer (R61): een volgende lezing wordt een voorstel.
"""
import sys

B = [
    # slug, was, departure (None = ongewijzigd, "" = leeg), checkout ("" = leeg), times_note ("" = leeg), reden en citaat
    ("strandcamping-groede-groede", "vast 10:00", None, "12:00",
     "Op de dag van vertrek kunt u tot 12:00 uur op uw kampeerplaats blijven",
     "10:00 kwam uit het kort verblijf 'beschikbaar van 19:00 tot 10:00 uur, voor maximaal 16 uur tegen een voordelig tarief'"),
    ("landgoedcamping-westerwolde-hoog-soeren", "vast 08:00", "", "", "",
     "08:00 kwam uit de nachtrust 'Tussen 22.00 uur en 08.00 uur dient men op de camping stilte in acht te nemen'; de "
     "eerdere 11:00 ('Uitchecktijd 11:00 uur') staat op de pagina van de Woodlodge; voor de kampeerplaatsen noemt de site geen tijd"),
    ("minicamping-het-vogelbos-erica", "vast 08:00", None, "11:00", "Check-out : | 08:00 - 11:00",
     "08:00 is het begin van het tijdvak waarin je uitcheckt"),
    ("biesboschhoeve-drimmelen", "vast 12:00", None, "", "Vertrektijd op zondag voor 12.00 uur",
     "12:00 geldt alleen op zondag; 'Vertrek voor 11.00 uur' hoort bij de Bever- en Zeearendkeet; voor de andere dagen noemt de site geen tijd"),
    ("bosveen-klazienaveen", "vast 11:00", None, "12:00", "Aankomst na 13.00 uur, vertrek vóór 12.00 uur",
     "11:00 kwam uit de tarieftabel 'Aankomst vanaf 13.00 Vertrek voor 11.00 weekend vrij t/m ma | € 275,-'"),
    ("camping-vakantiepark-t-akkertien-vollenhove", "vast 13:15", None, "",
     "Hoe laat moeten we op de dag van vertrek weer weg? Bij een kampeerplaats is dit vanaf 13.15 uur",
     "de site geeft bij de vraag over vertrekken de aankomsttijden (vanaf 13.15, accommodaties vanaf 15.00, groepen vanaf 17.00)"),
    ("de-nachtzwaluw-nieuwkoop", "vast 10:00", None, "12:00", "Op de dag van vertrek dient u voor 12:00 de plaats te hebben verlaten",
     "10:00 kwam uit het blok van de huuraccommodatie 'Vertrektijd: 10.00 uur (op zondag 17.00 uur) € 125,00 per dag'"),
    ("camperplaats-loosterstee-vriescheloo", "vast 11:00", None, "17:00",
     "Op de dag van vertrek dient u uiterlijk om 17.00 uur de staanplaats te hebben verlaten. Na 17.00 uur rekent het systeem een nieuwe overnachting",
     "11:00 geldt voor de camperplek met hottub ('Mocht u graag langer willen blijven, u mag altijd gebruik maken van een camperplek zonder hottub')"),
    ("camping-de-pallegarste-marienberg", "vast 10:00", None, "",
     "Wij verzoeken u om op de vertrekdag de camping voor onderstaande tijden te verlaten. Kampeerplaats met Privé sanitair (Luxe): voor 10:00 uur",
     "10:00 geldt voor de luxe plaats met privé sanitair en de accommodaties; voor een gewone kampeerplaats noemt de site (ook live) geen tijd"),
    ("de-strohalm-scharendijke", "vast 10:00", "", "", "",
     "10:00 kwam uit de tariefregel van het korte verblijf '18:00-10:00 uur ... | € 16,50'; voor een gewone nacht noemt de site geen tijd (vóór 21 november ook leeg)"),
    ("camping-de-wilhelminahoeve-elsloo", "vast 13:00", "", "", "",
     "13:00 kwam uit 'een kampeerplek vaak maar tot een uur of 13.00 is gereserveerd', een zin over aankomen (vóór 21 november leeg)"),
    ("camping-stadspark-groningen", "vast 12:00", "", "", "",
     "12:00 kwam uit 'Vrijdag om 12 uur gaat onze poort open, deze sluit om zondag 12 uur' (weekendcamping); geen vertrektijd per nacht (vóór 21 november leeg)"),
    ("kleine-camping-de-duin-blokzijl", "vast 11:00", "vrij", "",
     "U mag vrij aankomen en vertrekken tussen 8:00 en 22:00. Wij werken niet met vaste aankomst- vertrektijden",
     "11:00 kwam uit de algemene voorwaarden; de eigen vragenpagina zegt letterlijk dat er geen vaste tijden zijn (vóór 21 november: vrij)"),
    ("entourage-vlagtwedde", "vast 10:00", None, "12:00", "Vertrek tussen 10.00 - 12.00 uur",
     "10:00 is het begin van het tijdvak; uiterlijk is 12:00"),
]
SLOT = ["departure", "checkout_until", "times_note"]


def lit(s):
    return "null" if s == "" else "'" + s.replace("'", "''") + "'"


def updates():
    out = []
    for slug, was, dep, tijd, noot, reden in B:
        sets = [f"checkout_until = {lit(tijd)}", f"times_note = {lit(noot)}"]
        if dep is not None:
            sets.insert(0, f"departure = {lit(dep)}")
        arr = ", ".join(f"'{v}'" for v in SLOT)
        sets.append(f"sources = pg_temp.slot(p.sources, array[{arr}])")
        out.append(f"-- {slug} (was {was}): {reden}\nupdate public.places p set {', '.join(sets)}\nwhere p.slug = {lit(slug)};")
    return out


def main():
    droog = "--droog" in sys.argv
    slugs = ", ".join(lit(b[0]) for b in B)
    print("-- Backlog 46b (12 december 2026): vertrektijden uit een aankomst-, huur-, tarief- of stiltezin. Gemaakt door")
    print("-- besluiten.py. Back-up: private.b46b_vertrek_20261212. EENMALIG uitgevoerd op 12 december 2026. Terugzetten:")
    print("--   update public.places p set departure = b.departure, checkout_until = b.checkout_until, times_note = b.times_note,")
    print("--   sources = b.sources from private.b46b_vertrek_20261212 b where p.id = b.id;")
    print("create or replace function pg_temp.slot(s jsonb, velden text[]) returns jsonb language sql as $$")
    print("  select jsonb_set(coalesce(s, '{}'::jsonb), '{beheer}', (select jsonb_agg(distinct x order by x) from (")
    print("    select jsonb_array_elements_text(coalesce(s->'beheer', '[]'::jsonb)) x union select unnest(velden)) y))")
    print("$$;")
    if droog:
        print("do $droog$ declare n_status int; n_rij int; begin")
        print(f"create temp table voor on commit drop as select id, slug, status from public.places where slug in ({slugs});")
    else:
        print("begin;")
        print("create table if not exists private.b46b_vertrek_20261212 as")
        print("  select id, slug, status, departure, checkout_until, checkin_from, times_note, departure_check, sources, now() as bewaard_op")
        print(f"  from public.places where slug in ({slugs});")
        print("alter table private.b46b_vertrek_20261212 enable row level security;")
        print("revoke all on private.b46b_vertrek_20261212 from anon, authenticated;")
    for u in updates():
        print("\n" + u)
    if droog:
        print("select count(*) into n_rij from voor;")
        print("select count(*) into n_status from voor v join public.places p on p.id = v.id where p.status <> v.status;")
        print("raise exception 'DROOG: % plekken, % met een andere status: %', n_rij, n_status,")
        print("  (select string_agg(v.slug || ' ' || v.status || '->' || p.status, ', ') from voor v join public.places p on p.id = v.id where p.status <> v.status);")
        print("end $droog$;")
    else:
        print("\ncommit;")


if __name__ == "__main__":
    main()
