#!/usr/bin/env bash
# Inlogmail van VrijStaan in Supabase zetten (sjabloon supabase/templates/inlogcode.html, met de code groot erin).
# Kan pas als Supabase een eigen mailserver heeft (Authentication → SMTP Settings, bijvoorbeeld Resend): zonder eigen
# SMTP weigert Supabase eigen sjablonen op het gratis plan. Nodig: SUPABASE_ACCESS_TOKEN in de omgeving.
#   web/scripts/inlogmail.sh
set -euo pipefail
dir="$(cd "$(dirname "$0")/.." && pwd)"
python3 - "$dir/supabase/templates/inlogcode.html" <<'PY' |
import json, re, sys
html = re.sub(r"<!--.*?-->\n", "", open(sys.argv[1]).read(), count=1, flags=re.S)
subject = "Je inlogcode voor VrijStaan: {{ .Token }}"
print(json.dumps({
  "mailer_subjects_magic_link": subject, "mailer_subjects_confirmation": subject,
  "mailer_templates_magic_link_content": html, "mailer_templates_confirmation_content": html,
  # Met een eigen mailserver kan de limiet omhoog (ingebouwde mailer: 2 per uur voor de hele site)
  "rate_limit_email_sent": 30,
}))
PY
  curl -sS --fail-with-body -X PATCH "https://api.supabase.com/v1/projects/qkrmthrhwmmmwswmfgwc/config/auth" \
    -H "Authorization: Bearer $SUPABASE_ACCESS_TOKEN" -H "Content-Type: application/json" --data-binary @- >/dev/null
echo "Inlogmail ingesteld."
