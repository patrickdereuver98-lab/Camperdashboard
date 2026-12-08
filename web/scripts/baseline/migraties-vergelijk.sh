#!/usr/bin/env bash
# Vergelijkt de migratieversies in supabase_migrations.schema_migrations (live) met de bestanden in web/supabase/migrations/.
# Alleen lezen. Nodig: SUPABASE_ACCESS_TOKEN in de omgeving. Uitkomst 0 als elk bestand live staat (of een bekende
# uitzondering is) en elke live versie na de nulmigratie een bestand heeft.
#   web/scripts/baseline/migraties-vergelijk.sh
set -euo pipefail
here="$(cd "$(dirname "$0")/../.." && pwd)"
tmp="$(mktemp)"; trap 'rm -f "$tmp"' EXIT
"$here/scripts/sql.sh" "select version, name from supabase_migrations.schema_migrations order by version" > "$tmp"
python3 - "$tmp" "$here/supabase/migrations" <<'PY'
import json, os, re, sys
live = {r["version"]: r["name"] for r in json.loads(open(sys.argv[1]).read().strip().splitlines()[0])}
files = {m[1]: m[2] for f in sorted(os.listdir(sys.argv[2])) if (m := re.match(r"(\d+)_(.*)\.sql$", f))}
baseline = next(v for v, n in files.items() if n == "baseline")  # staat live onder de naam van de laatste oude migratie
# Bewust niet live (met reden); pas aan zodra Patrick ze toepast.
bewust = {
    "20261108100000": "bronnen_en_claims: blijft uit (R41)",
    "20261124100000": "beheer_alleen_met_tweestap: wacht tot elke beheerder een TOTP-factor heeft (audit 24 november)",
}
fout = 0
for v, n in files.items():
    if v in live and live[v] != n and v != baseline:
        print("NAAM VERSCHILT %s: bestand %s, live %s" % (v, n, live[v])); fout += 1
    elif v not in live and v not in bewust:
        print("ALLEEN BESTAND %s %s" % (v, n)); fout += 1
for v, n in live.items():
    if v > baseline and v not in files:
        print("ALLEEN LIVE %s %s" % (v, n)); fout += 1
print("%d bestanden, %d live, %d bewust niet live, %d afwijkingen" % (len(files), len(live), len(bewust), fout))
sys.exit(1 if fout else 0)
PY
