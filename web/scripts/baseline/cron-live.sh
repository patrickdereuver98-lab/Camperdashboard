#!/usr/bin/env bash
# Ververst web/supabase/baseline/cron-live.txt (naam, ritme en opdracht-vingerafdruk per cron-taak van live) en
# web/supabase/baseline/cron.sql. Alleen lezen op live, via de Management API (sql.sh, SUPABASE_ACCESS_TOKEN in de omgeving).
# De herbouwtest (web/supabase/tests/herbouw.sh) vergelijkt het cron-rooster na alle migraties met cron-live.txt.
# De vingerafdruk is md5 van de opdracht met witruimte samengevoegd, hetzelfde als in herbouw.sh.
#   web/scripts/baseline/cron-live.sh
set -euo pipefail
here="$(cd "$(dirname "$0")/../.." && pwd)"
tmp="$(mktemp)"; trap 'rm -f "$tmp"' EXIT
"$here/scripts/sql.sh" "select jobname, schedule, command from cron.job order by jobname" > "$tmp"
python3 - "$tmp" "$here/supabase/baseline" <<'PY'
import hashlib, json, sys
rows = json.loads(open(sys.argv[1]).read().strip().splitlines()[0])
out = sys.argv[2]
q = lambda s: "'" + s.replace("'", "''") + "'"
snap = sorted("%s\t%s\t%s" % (r["jobname"], r["schedule"], hashlib.md5(" ".join(r["command"].split()).encode()).hexdigest()) for r in rows)
open(out + "/cron-live.txt", "w").write("\n".join(snap) + "\n")
hdr = ("-- Cron-taken van live (zonder geheimen: de opdrachten lezen sleutels uit private.secrets).\n"
       "-- De taken staan ook in de migratie 20261208100000_cron_gelijk_aan_live.sql: bij een nieuw project is dit bestand niet\n"
       "-- nodig. Het blijft als leesbaar overzicht. Verversen vanaf live: web/scripts/baseline/cron-live.sh. Niet in een testdatabase laten lopen.\n")
open(out + "/cron.sql", "w").write(hdr + "".join("select cron.schedule(%s, %s, %s);\n" % (q(r["jobname"]), q(r["schedule"]), q(r["command"])) for r in rows))
print("%d cron-taken geschreven" % len(rows))
PY
