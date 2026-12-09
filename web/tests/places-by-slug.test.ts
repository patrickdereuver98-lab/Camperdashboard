// Taak 7: Mijn reis haalt alleen de plekken van je reizen op (`/api/places?slugs=`), niet de hele lijst van ±300 kB.
import { strict as assert } from "node:assert";
import { describe, it } from "node:test";
import { EARLY_TRIP_PLACES, MAX_SLUGS, parseSlugs, slugsKey, TRIP_PLACES_SCRIPT } from "../src/lib/places-by-slug.ts";

describe("slugsKey: welke plekken Mijn reis en Bewaard ophalen", () => {
  it("sorteert en haalt dubbele weg, zodat dezelfde reis hetzelfde adres (en dezelfde cache) krijgt", () => {
    assert.equal(slugsKey(["b-plek", "a-plek", "b-plek"]), "a-plek,b-plek");
    assert.equal(slugsKey(["a-plek", "b-plek"]), slugsKey(["b-plek", "a-plek"]));
  });

  it("geeft een lege sleutel zonder plekken: dan niets ophalen", () => {
    assert.equal(slugsKey([]), "");
  });

  it("laat ongeldige sleutels weg (bijvoorbeeld uit een gedeelde link)", () => {
    assert.equal(slugsKey(["goed-1", "Fout!", "", "x".repeat(121), "../api"]), "goed-1");
  });

  it("geeft null boven wat de API in één keer teruggeeft: dan de hele lijst", () => {
    const veel = Array.from({ length: MAX_SLUGS + 1 }, (_, i) => `plek-${i}`);
    assert.equal(slugsKey(veel), null);
    assert.equal(slugsKey(veel.slice(0, MAX_SLUGS))?.split(",").length, MAX_SLUGS);
  });
});

describe("parseSlugs: de API-route", () => {
  it("neemt alleen geldige sleutels, hoogstens MAX_SLUGS", () => {
    assert.deepEqual([...parseSlugs("a,b,Fout,a")], ["a", "b"]);
    const veel = Array.from({ length: MAX_SLUGS + 50 }, (_, i) => `p-${i}`).join(",");
    assert.equal(parseSlugs(veel).size, MAX_SLUGS);
  });

  it("past bij slugsKey: alles wat slugsKey vraagt, geeft de API terug", () => {
    const key = slugsKey(Array.from({ length: MAX_SLUGS }, (_, i) => `plek-${i}`))!;
    assert.equal(parseSlugs(key).size, MAX_SLUGS);
  });
});

/** Het script uit de HTML draaien met een nagebootste opslag, adresbalk en fetch; geeft de sleutel die het ophaalt */
function runScript(stored: unknown, search = ""): string | undefined {
  const w: Record<string, unknown> = {};
  const fetched: string[] = [];
  const run = new Function("window", "localStorage", "location", "fetch", "URLSearchParams", TRIP_PLACES_SCRIPT);
  run(
    w,
    { getItem: () => (stored === undefined ? null : JSON.stringify(stored)) },
    { search },
    (url: string) => (fetched.push(url), Promise.resolve(new Response("[]"))),
    URLSearchParams,
  );
  const early = w[EARLY_TRIP_PLACES] as { key: string } | undefined;
  if (early) assert.equal(fetched[0], `/api/places?slugs=${encodeURIComponent(early.key)}`);
  else assert.equal(fetched.length, 0);
  return early?.key;
}

describe("TRIP_PLACES_SCRIPT: de HTML van Mijn reis haalt de plekken al op", () => {
  it("maakt dezelfde sleutel als slugsKey, over alle reizen, zonder eigen punten", () => {
    const list = {
      active: "reis-1",
      trips: [
        { id: "reis-1", name: "A", stops: [{ slug: "zee-plek", nights: 1 }, { slug: "eigen-punt-1", nights: 1, point: { name: "Thuis", lat: 52, lng: 5 } }] },
        { id: "reis-2", name: "B", stops: [{ slug: "bos-plek", nights: 2 }, { slug: "zee-plek", nights: 1 }] },
      ],
    };
    assert.equal(runScript(list), slugsKey(["zee-plek", "bos-plek"]));
  });

  it("leest ook de oude versies (een lijst, of { v, stops })", () => {
    assert.equal(runScript([{ slug: "b", nights: 1 }, { slug: "a", nights: 0 }]), "a,b");
    assert.equal(runScript({ v: 3, stops: [{ slug: "c", nights: 1 }] }), "c");
  });

  it("neemt een gedeelde reis uit ?r= mee, ongeldige sleutels niet", () => {
    assert.equal(runScript([{ slug: "eigen", nights: 1 }], "?r=gedeeld-2.3,gedeeld-1,Fout!.2&d=2027-05-01"), "eigen,gedeeld-1,gedeeld-2");
  });

  it("doet niets zonder reis, met kapotte opslag of met te veel plekken", () => {
    assert.equal(runScript(undefined), undefined);
    assert.equal(runScript({ trips: [{ stops: [] }] }), undefined);
    assert.equal(runScript("geen json-reis"), undefined);
    const veel = Array.from({ length: MAX_SLUGS + 1 }, (_, i) => ({ slug: `plek-${i}`, nights: 1 }));
    assert.equal(runScript(veel), undefined);
  });
});
