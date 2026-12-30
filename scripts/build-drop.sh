#!/usr/bin/env bash
# Builds the demo as a static folder for Netlify Drop (or any static host):
# the site at /, the owner portal at /portal.html, and a zip of the same.
set -euo pipefail
cd "$(dirname "$0")/.."
npx vite build >/dev/null
OUT=drop/mahogany-chappelle-demo
rm -rf drop && mkdir -p "$OUT/assets"
cp dist/bottle.html "$OUT/index.html"
cp dist/bottle.html "$OUT/bottle.html"   # the portal links back to bottle.html
cp dist/portal.html "$OUT/portal.html"
cp -r dist/mc "$OUT/mc"
find dist/assets -type f ! -name 'main-*' -exec cp {} "$OUT/assets/" \;
# Concept work for an unannounced brand: keep it out of search engines,
# and let browsers cache the hashed assets.
cat > "$OUT/_headers" <<'H'
/*
  X-Robots-Tag: noindex, nofollow
/assets/*
  Cache-Control: public, max-age=31536000, immutable
H
printf 'User-agent: *\nDisallow: /\n' > "$OUT/robots.txt"
for f in $(grep -ho 'assets/[^"]*' "$OUT"/*.html | sort -u); do
  test -f "$OUT/$f" || { echo "missing $f" >&2; exit 1; }
done
# index.html sits at the zip's root, so Netlify Drop can take the zip as is.
(cd "$OUT" && zip -qrX ../mahogany-chappelle-demo.zip .)
du -sh "$OUT" drop/mahogany-chappelle-demo.zip
