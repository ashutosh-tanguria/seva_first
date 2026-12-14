#!/usr/bin/env bash
set -euo pipefail

root=$(cd "$(dirname "$0")/../.." && pwd)
name=readiness-atlas-0.2.0

apk="$root/android/app/build/outputs/apk/debug/app-debug.apk"
dist="$root/app/dist"
test -f "$dist/sw.js"
test -f "$apk"
mkdir -p "$root/release"
stage=$(mktemp -d "$root/release/.stage.XXXXXX")
trap 'rm -r "$stage"' EXIT
output="$stage/$name"
mkdir -p "$output/web/app/server" "$output/evidence" "$output/licenses"
cp -R "$dist" "$output/web/app/"
cp "$root/app/server/"{api,index}.mjs "$output/web/app/server/"
cp -R "$root/contracts" "$output/web/"
mkdir -p "$output/web/fixtures/updates"
cp "$root/fixtures/"{atlas-45,hero-routing,optimization-five,stockout-six}.json "$output/web/fixtures/"
cp "$root/fixtures/updates/atlas-45-v2.json" "$output/web/fixtures/updates/"
cp "$root/docs/GEOGRAPHY.md" "$output/"
cp "$root/HANDOFF.md" "$output/"
cp "$root/app/node_modules/leaflet/LICENSE" "$output/licenses/Leaflet.txt"
cp "$root/app/node_modules/@fontsource-variable/dm-sans/LICENSE" "$output/licenses/DM-Sans-OFL.txt"
cp "$apk" "$output/readiness-atlas-debug.apk"
cp "$root/app/docs/evidence/experience/"* "$output/evidence/"
cat > "$output/START.txt" <<'INSTRUCTIONS'
Readiness Atlas 0.2.0
Local competition demonstration. Clinical distribution locked.

Web release
From this directory run with Node 22:
  node web/app/server/index.mjs
Open http://127.0.0.1:4173/community or http://127.0.0.1:4173/planner.
If the port is occupied, set ATLAS_PORT to a free port and use that origin.
No package install and no external runtime service are needed for this build.

Android debug APK
Install only on an authorized demonstration device. This APK is debug-signed.
The app bundles the Ghatal map and sample directory publisher.
Native device verification remains pending. Do not test by calling 112.

See HANDOFF.md for verification and GEOGRAPHY.md for source and ODbL notices.
INSTRUCTIONS
(
  cd "$output"
  find . -type f ! -name 'SHA256SUMS' -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS
)
tar -C "$stage" -czf "$stage/$name.tar.gz" "$name"
mv "$stage/$name.tar.gz" "$root/release/$name.tar.gz"
cp "$apk" "$root/release/readiness-atlas-debug.apk"
printf '%s\n' "$root/release/$name.tar.gz"
