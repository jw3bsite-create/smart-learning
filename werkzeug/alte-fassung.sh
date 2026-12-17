#!/usr/bin/env bash
# Baut die alte Fassung (vor der Neugestaltung „Tiefe“, 17.12.2026) und legt
# sie unter dist/alt/ neben die App. Gleiche Adresse, gleiche Daten: So lassen
# sich alt und neu direkt vergleichen (Einstellungen → Aussehen → Fassung).
#
# Der Stand ist fest. Dazu kommt werkzeug/alte-fassung.patch: Rückweg zur
# neuen Fassung, eigener Vorrat des Dienst-Arbeiters (sonst löschten sich die
# beiden gegenseitig), keine Push-Anmeldung (sonst doppelte Erinnerungen).
#
# Aufruf nach "npm run build":  bash werkzeug/alte-fassung.sh
set -euo pipefail
STAND=6fb0e68a3c10234ac0750d8c73cf901ad883a3e3
WURZEL="$(git rev-parse --show-toplevel)"
ZIEL="$WURZEL/dist/alt"
ARBEIT="$(mktemp -d)"
git -C "$WURZEL" cat-file -e "$STAND^{commit}" 2>/dev/null || git -C "$WURZEL" fetch --quiet origin "$STAND"
git -C "$WURZEL" worktree add --quiet --detach "$ARBEIT/quelle" "$STAND"
trap 'cd "$WURZEL"; git -C "$WURZEL" worktree remove --force "$ARBEIT/quelle"; rm -rf "$ARBEIT"' EXIT
cd "$ARBEIT/quelle"
git apply "$WURZEL/werkzeug/alte-fassung.patch"
npm ci --no-audit --no-fund --loglevel=error
npm run build --silent
rm -rf "$ZIEL"
cp -r dist "$ZIEL"
echo "Alte Fassung liegt in dist/alt."
