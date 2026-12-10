"""Stealth-lezer van VrijStaan (bronnenbeleid §3a).

Leest websites die de gewone scraper niet of nauwelijks kon lezen, met Scrapling in stealth-modus: een echte browser
die zich als gewone bezoeker voordoet en Cloudflare-controles oplost. De lezer haalt alleen op; de pipeline (edge
function, acties stealth_*) kiest de pagina's en leest ze uit met dezelfde extractor als de gewone scraper.

Grenzen die blijven (bronnenbeleid §3a): geen inlog- of betaalmuren, hoogstens één verzoek per 5 seconden per host,
hoogstens 7 subpagina's per site per ronde, en bij 429 langzamer in plaats van sneller.

Omgeving:
  PIPELINE_URL      https://<project>.supabase.co/functions/v1/pipeline
  PIPELINE_KEY      optioneel: internal_secrets.pipeline_key. Zonder sleutel meldt de lezer zich aan met een GitHub-
                    OIDC-token (alleen in de workflow stealth-lezer.yml op main, die id-token: write heeft)
  STEALTH_PROXIES   optioneel: proxy-adressen, gescheiden door komma's (http://user:pass@host:port)
  STEALTH_MINUTES   hoe lang één run mag duren (standaard 50)
  STEALTH_BATCH     plekken per aanvraag (standaard 5)
  STEALTH_SHARD     optioneel: welk deel van de hosts deze lezer doet (0, 1, …), samen met STEALTH_SHARDS
  STEALTH_SHARDS    optioneel: aantal lezers tegelijk (standaard 1)
  STEALTH_CHROME    optioneel: pad naar een eigen Chromium (anders die van `scrapling install`)
"""

from __future__ import annotations

import base64
import json
import os
import re
import sys
import time
import urllib.request
from urllib.parse import urljoin, urlsplit, urlunsplit

HOST_DELAY_S = 5.0
PAGE_TIMEOUT_MS = 45_000
PDF_MAX_BYTES = 3_000_000
ROBOTS_AGENT = "VrijStaanBot"

# Adressen die naar een inlog- of accountpagina wijzen: die lezen we niet
LOGIN_PATH = re.compile(r"/(login|inloggen|aanmelden|signin|sign-in|account|mijn-account|wp-admin|wp-login)", re.I)


class TooManyRequests(Exception):
    """429: de site vraagt ons langzamer te gaan. We stoppen met deze plek; de wachtrij probeert het later opnieuw."""


class PageFailed(Exception):
    """403, 5xx en andere fouten (geen 404/410): de pagina haperde. Telt als mislukt, zodat apply_scrape niets wist."""

# Zoveel plekken moeten er minstens gelezen zijn voordat "alles faalde" een rode run is. Een shard die maar twee
# onbereikbare sites kreeg (run 8 december 20:48: "2 plekken gelezen, 0 met gegevens, 2 fouten") zegt niets over de
# lezer; die fouten staan per plek in de pipeline. Bewust los van STEALTH_BATCH: `main()` haalt batches tot de
# wachtrij leeg is, dus een kapotte lezer op een shard met vijf of meer plekken is rood. Bekend risico: krijgt elke
# shard minder dan vijf plekken, dan blijft een kapotte lezer groen, met wel een waarschuwing in de samenvatting.
MIN_PLEKKEN_VOOR_ROOD = 5


def gone(status: int) -> bool:
    """404 en 410: de pagina bestaat niet (meer). Dat is een antwoord, geen hapering."""
    return status in (404, 410)


def failed_status(status: int) -> bool:
    """Telt deze HTTP-status als mislukte pagina? Alles vanaf 400 behalve 404/410 (429 stopt de plek apart)."""
    return status >= 400 and not gone(status)


class HostClock:
    """Hoogstens één verzoek per HOST_DELAY_S seconden per host (www. telt als dezelfde host)."""

    def __init__(self, delay: float = HOST_DELAY_S, now=time.monotonic, sleep=time.sleep):
        self.delay, self.now, self.sleep = delay, now, sleep
        self.last: dict[str, float] = {}

    def wait(self, url: str) -> None:
        host = (urlsplit(url).hostname or "").removeprefix("www.")
        prev = self.last.get(host)
        if prev is not None:
            rest = self.delay - (self.now() - prev)
            if rest > 0:
                self.sleep(rest)
        self.last[host] = self.now()


def is_login_wall(url: str, html: str) -> bool:
    """Inlogpagina of pagina die alleen na inloggen inhoud toont: een wachtwoordveld en weinig andere tekst."""
    if LOGIN_PATH.search(urlsplit(url).path):
        return True
    if not re.search(r"<input[^>]+type=[\"']?password", html, re.I):
        return False
    text = re.sub(r"<script[\s\S]*?</script>|<style[\s\S]*?</style>|<[^>]+>", " ", html)
    return len(re.sub(r"\s+", " ", text)) < 2500


def home_candidates(website: str) -> list[str]:
    """Het opgegeven adres, de hoofdpagina van het domein en de variant met of zonder www (zoals pages.ts)."""
    u = urlsplit(website)
    out = [website]
    if len([p for p in u.path.split("/") if p]) == 1:
        out.append(urlunsplit((u.scheme, u.netloc, "/", "", "")))
    host = u.netloc[4:] if u.netloc.startswith("www.") else f"www.{u.netloc}"
    out.append(urlunsplit((u.scheme, host, u.path or "/", u.query, "")))
    return list(dict.fromkeys(out))


def robots_disallows(robots: str, url: str) -> bool:
    """Wil de site ons niet? We lezen toch (besluit eigenaar), maar leggen het vast in sources.stealth."""
    if not robots.strip():
        return False
    from protego import Protego

    return not Protego.parse(robots).can_fetch(url, ROBOTS_AGENT)


def sitemaps_from_robots(robots: str) -> list[str]:
    return re.findall(r"^\s*sitemap:\s*(\S+)", robots, re.I | re.M)


SITEMAP_FETCHES = 4  # zoals sitemapPages in pipeline/index.ts: hoogstens vier sitemaps per site
SITEMAP_CHARS = 1_000_000  # per sitemap naar de pipeline; de <loc>-regels daarvoor blijven bruikbaar


def fetch_sitemaps(get, origin: str, robots: str, limit: int = SITEMAP_FETCHES) -> list[str]:
    """Sitemaps uit robots.txt (anders /sitemap.xml); bij een sitemap-index ook de onderliggende, die met pagina's eerst.

    `get(url)` geeft (status, content-type, body). Zonder de onderliggende sitemaps gaf een index (Yoast, WordPress,
    veel boekingssystemen) geen enkele pagina: bij De Stamhoeve (backlog 53) stond de vertrekzin op
    /veelgestelde-vragen/, die alleen in page-sitemap.xml onder sitemap_index.xml staat. /sitemap.xml proberen we alleen
    als robots.txt niets bruikbaars gaf: meestal is het dezelfde index, en elk verzoek kost 5 seconden wachttijd.
    """

    def key(u: str) -> str:  # www. en zonder www. zijn dezelfde sitemap
        return re.sub(r"^(https?://)www\.", r"\1", u)

    def host(u: str) -> str:
        return (urlsplit(u).hostname or "").removeprefix("www.")

    def own_site(u: str) -> bool:  # geen CDN, andere site of file:/ftp: uit een index
        return urlsplit(u).scheme in ("http", "https") and host(u) == host(origin)

    fallback = urljoin(origin, "/sitemap.xml")
    queue: list[str] = []
    for u in [*(urljoin(origin, x) for x in sitemaps_from_robots(robots)), fallback]:
        if key(u) not in {key(q) for q in queue}:
            queue.append(u)
    xmls: list[str] = []
    fetched = 0
    for url in queue:  # de lijst groeit tijdens het lopen met de sitemaps uit een index
        if fetched >= limit:
            break
        if url == fallback and xmls:
            continue
        fetched += 1
        try:
            status, ctype, body = get(url)
        except TooManyRequests:
            raise
        except Exception:  # noqa: BLE001 - een kapotte sitemap laat de plek niet mislukken
            continue
        if status != 200 or not re.search(r"xml|text/plain", ctype):
            continue
        xml = text(body)[:SITEMAP_CHARS]
        if xml in xmls:
            continue
        xmls.append(xml)
        if re.search(r"<sitemapindex", xml, re.I):
            subs = [urljoin(url, m.replace("&amp;", "&")) for m in re.findall(r"<loc>\s*([^<\s]+)\s*</loc>", xml, re.I)]
            subs = [u for u in subs if own_site(u)]
            subs.sort(key=lambda u: not re.search(r"(^|[/_-])(pages?|pagina'?s?)([-_./]|$)", urlsplit(u).path, re.I))
            known = {key(q) for q in queue}
            queue.extend(u for u in subs if key(u) not in known)
    return xmls


OIDC_AUDIENCE = "vrijstaan-pipeline"
OIDC_REUSE_S = 240  # tokens van GitHub zijn kort geldig; na 4 minuten een nieuw


class GithubToken:
    """OIDC-token van GitHub Actions voor de pipeline, zodat er geen geheim in GitHub hoeft te staan."""

    def __init__(self, request_url: str, request_token: str, now=time.monotonic):
        self.request_url, self.request_token, self.now = request_url, request_token, now
        self.value, self.at = "", -OIDC_REUSE_S

    def get(self) -> str:
        if not self.value or self.now() - self.at > OIDC_REUSE_S:
            sep = "&" if "?" in self.request_url else "?"
            req = urllib.request.Request(
                f"{self.request_url}{sep}audience={OIDC_AUDIENCE}",
                headers={"Authorization": f"Bearer {self.request_token}"},
            )
            with urllib.request.urlopen(req, timeout=30) as res:
                self.value, self.at = json.loads(res.read())["value"], self.now()
        return self.value


class Pipeline:
    def __init__(self, url: str, key: str | None = None, token: GithubToken | None = None):
        self.url, self.key, self.token = url, key, token

    def headers(self) -> dict[str, str]:
        h = {"Content-Type": "application/json"}
        if self.key:
            h["x-pipeline-key"] = self.key
        elif self.token:
            h["x-github-oidc"] = self.token.get()
        return h

    def call(self, action: str, **body):
        req = urllib.request.Request(
            self.url,
            data=json.dumps({"action": action, **body}).encode(),
            headers=self.headers(),
            method="POST",
        )
        with urllib.request.urlopen(req, timeout=120) as res:
            return json.loads(res.read())


class Reader:
    """Eén browser voor de hele run; verzoeken per host met wachttijd."""

    def __init__(self, proxies: list[str]):
        from scrapling.engines.toolbelt import ProxyRotator
        from scrapling.fetchers import StealthySession

        self.rotator = ProxyRotator(proxies) if proxies else None
        opts = {"headless": True, "solve_cloudflare": True, "block_webrtc": True, "timeout": PAGE_TIMEOUT_MS, "locale": "nl-NL"}
        if self.rotator:
            opts["proxy_rotator"] = self.rotator
        if os.environ.get("STEALTH_CHROME"):
            opts["executable_path"] = os.environ["STEALTH_CHROME"]
        self.session = StealthySession(**opts)
        self.session.start()
        self.clock = HostClock()

    def close(self):
        self.session.close()

    def html(self, url: str) -> str | None:
        """HTML na JavaScript; None bij 404/410 of een inlogmuur. 429 stopt de plek; 403, 5xx en andere fouten geven
        PageFailed, zodat de pagina als mislukt telt (review nov. 2026, R21)."""
        self.clock.wait(url)
        page = self.session.fetch(url, network_idle=True)
        if page.status == 429:
            raise TooManyRequests(f"HTTP 429 van {urlsplit(url).hostname}")
        if gone(page.status):
            return None
        if failed_status(page.status):
            raise PageFailed(f"HTTP {page.status}")
        html = page.html_content or ""
        return None if not html or is_login_wall(str(page.url or url), html) else html

    def raw(self, url: str) -> tuple[int, str, bytes]:
        """Robots.txt, sitemaps en PDF's: zonder browser, met de vingerafdruk van Chrome."""
        from scrapling.fetchers import Fetcher

        self.clock.wait(url)
        kw = {"impersonate": "chrome", "stealthy_headers": True, "timeout": 20}
        if self.rotator:
            kw["proxy_rotator"] = self.rotator
        page = Fetcher.get(url, **kw)
        if page.status == 429:
            raise TooManyRequests(f"HTTP 429 van {urlsplit(url).hostname}")
        ctype = str((page.headers or {}).get("content-type", ""))
        return page.status, ctype, page.body or b""


def text(body: bytes) -> str:
    return body.decode("utf-8", errors="replace")


def read_place(reader: Reader, pipe: Pipeline, place: dict) -> dict:
    home, html = None, None
    for cand in home_candidates(place["website"]):
        try:
            html = reader.html(cand)
        except TooManyRequests:
            raise
        except Exception as e:  # noqa: BLE001 - volgende kandidaat
            print(f"  {cand}: {e}", file=sys.stderr)
            continue
        if html:
            home = cand
            break
    if not home or not html:
        raise RuntimeError("Startpagina niet te lezen (ook niet met stealth)")

    origin = urlunsplit((*urlsplit(home)[:2], "", "", ""))
    robots = ""
    try:
        status, _, body = reader.raw(urljoin(origin, "/robots.txt"))
        robots = text(body) if status == 200 else ""
    except TooManyRequests:
        raise
    except Exception:  # noqa: BLE001 - geen robots.txt is ook goed
        pass

    # Zonder vertrekregel (next_stealth_batch.focus): huisregels, FAQ, reglement en voorwaarden eerst, meer PDF's
    focus = bool(place.get("focus"))
    plan = pipe.call("stealth_plan", home=home, html=html, focus=focus)
    if plan.get("wantSitemap"):
        xmls = fetch_sitemaps(reader.raw, origin, robots)
        if xmls:
            plan = pipe.call("stealth_plan", home=home, html=html, sitemaps=xmls, focus=focus)

    # page_urls loopt gelijk op met pages: de AI-lezer noemt bij elk citaat de pagina (pipeline/ai.ts)
    pages, page_urls, failed, seen = [html], [home], 0, [home]

    def read_all(urls: list[str]):
        nonlocal failed
        for u in urls:
            seen.append(u)
            try:
                h = reader.html(u)
            except TooManyRequests:
                raise
            except Exception:  # noqa: BLE001 - telt als haperende pagina: apply_scrape wist dan niets
                failed += 1
                continue
            if h:
                pages.append(h)
                page_urls.append(u)

    read_all(plan.get("picked", []))
    deeper = pipe.call("stealth_deeper", home=home, pages=pages, seen=seen, focus=focus)
    read_all(deeper.get("deeper", []))

    pdfs = []
    for u in deeper.get("pdfs", []):
        try:
            status, ctype, body = reader.raw(u)
        except TooManyRequests:
            raise
        except Exception:  # noqa: BLE001 - mislukte PDF telt als haperende pagina (R21)
            failed += 1
            continue
        if failed_status(status):
            failed += 1
        elif status == 200 and "pdf" in ctype and len(body) <= PDF_MAX_BYTES:
            pdfs.append(base64.b64encode(body).decode())

    return pipe.call(
        "stealth_apply",
        id=place["id"],
        home=home,
        pages=pages,
        urls=page_urls,
        pdfs=pdfs,
        failed=failed,
        links=plan.get("links", 0),
        robots_disallows=robots_disallows(robots, home),
        proxy=reader.rotator is not None,
    )


def main() -> int:
    url, key = os.environ.get("PIPELINE_URL"), os.environ.get("PIPELINE_KEY")
    oidc_url, oidc_token = os.environ.get("ACTIONS_ID_TOKEN_REQUEST_URL"), os.environ.get("ACTIONS_ID_TOKEN_REQUEST_TOKEN")
    if not url or not (key or (oidc_url and oidc_token)):
        print("PIPELINE_URL en PIPELINE_KEY (of een GitHub-OIDC-token) zijn nodig", file=sys.stderr)
        return 2
    proxies = [p.strip() for p in os.environ.get("STEALTH_PROXIES", "").split(",") if p.strip()]
    deadline = time.monotonic() + 60 * float(os.environ.get("STEALTH_MINUTES", "50"))
    batch_size = int(os.environ.get("STEALTH_BATCH", "5"))
    shard = {"shard": int(os.environ.get("STEALTH_SHARD", "0")), "shards": int(os.environ.get("STEALTH_SHARDS", "1"))}
    pipe = Pipeline(url, key, None if key else GithubToken(oidc_url, oidc_token))
    reader = Reader(proxies)
    done = found = errors = record_failed = 0
    empty = False
    try:
        while time.monotonic() < deadline:
            batch = pipe.call("stealth_batch", n=batch_size, **shard)
            if not batch:
                print("Wachtrij leeg")
                empty = True
                break
            for place in batch:
                if time.monotonic() >= deadline:
                    break  # lease verloopt na een uur; de plek komt vanzelf terug
                print(f"{place.get('name')} ({place.get('reason')}): {place['website']}")
                try:
                    res = read_place(reader, pipe, place)
                    fields = res.get("fields", [])
                    found += bool(fields)
                    print(f"  {len(fields)} velden: {', '.join(fields)}")
                except Exception as e:  # noqa: BLE001 - fout vastleggen, door met de volgende
                    print(f"  fout: {e}", file=sys.stderr)
                    errors += 1
                    try:
                        pipe.call("stealth_apply", id=place["id"], error=str(e)[:300])
                    except Exception as e2:  # noqa: BLE001
                        print(f"  fout vastleggen mislukt: {e2}", file=sys.stderr)
                        record_failed += 1
                done += 1
    finally:
        reader.close()
    print(f"Klaar: {done} plekken gelezen, {found} met gegevens, {errors} fouten")
    if done and errors == done and not record_failed and done < MIN_PLEKKEN_VOOR_ROOD:
        # ::warning:: zet de regel in de samenvatting van de run in Actions, niet alleen in het log
        print(f"::warning::Alle {done} plekken faalden, maar dat is minder dan {MIN_PLEKKEN_VOOR_ROOD}: run blijft "
              "groen, de fouten staan per plek in de pipeline")
    write_output("meer", "false" if empty else "true")
    return exit_code(done, errors, record_failed)


def exit_code(done: int, errors: int, record_failed: int) -> int:
    """R72: een run waarin elke plek faalde, of waarin fouten niet eens vastgelegd konden worden (sleutel of OIDC
    stuk), is rood. Anders zag Actions een groen vinkje terwijl er niets gelezen werd. Faalden alle plekken maar waren
    het er minder dan MIN_PLEKKEN_VOOR_ROOD, dan blijft de run groen: de fouten zijn vastgelegd (backlog 22)."""
    if record_failed:
        return 1
    if done >= MIN_PLEKKEN_VOOR_ROOD and errors == done:
        return 1
    return 0


def write_output(name: str, value: str) -> None:
    """Uitvoer voor de workflow: is er nog werk, dan start die zichzelf opnieuw (geplande runs slaat GitHub vaak over)."""
    path = os.environ.get("GITHUB_OUTPUT")
    if path:
        with open(path, "a") as f:
            f.write(f"{name}={value}\n")


if __name__ == "__main__":
    sys.exit(main())
