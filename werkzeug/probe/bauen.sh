#!/bin/sh
# Baut die Probeadresse nach dist-probe: wenige Dateien mit festen Namen, damit
# beim nächsten Mal nur app.js, style.css und index.html neu hochgeladen werden.
set -e
cd "$(dirname "$0")/../.."
npx vite build --mode probe
cd dist-probe
rm -f assets/*.ttf assets/*.woff sw.js manifest.webmanifest symbol-512.png symbol-maskable-512.png symbol.ico .nojekyll
