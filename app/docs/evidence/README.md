# Verified demonstration evidence

[Current 0.2.0 captures and checks](experience/README.md) are available. The entries below record the earlier 0.1 release.

Captured from the local production application. Facility and village data are synthetic. Clinical distribution is locked.

| Evidence | Result |
|---|---|
| [Desktop planner](planner-desktop.png) and [390 px planner](planner-mobile.png) | Atlas coverage, real SVG directed graph and village inspector |
| [Antivenom route](hero-route.png), [advanced route](advanced-route.png), [facility inspector](facility-inspector.png) | Actual 15/35/65-minute fixture and dated facility records |
| [Stockout comparison](stockout-scenario.png), [shared bridge closure](shared-bridge.png) | Computed 5→2 change, alternatives and closed geometry |
| [Optimizer](optimizer.png) | B+C and 15,000 unique residents, with calculated alternatives |
| [Reachable](network-reachable.png), [server stopped](network-outage.png), [v2 recovery](network-recovered-v2.png) | Actual health probe, local cache and resumed validation |
| [English mobile](community-mobile.png), [Bengali with connection disabled](community-bengali-offline.png) | Published directory, manual search and translated offline guidance |
| [Chrome print preview](print-preview.png), [A4 card](village-card-a4.pdf), [A5 card](village-card-a5.pdf) | Offline Chromium preview and rendered bilingual cards. The A4 PDF has 2 pages and the A5 PDF has 4 pages. Every page carries the clinical-use lock. |
| [Performance samples](performance.json) | Five production-browser measurements per operation on the local i3 laptop. Includes browser-driver and assertion overhead. |
| [Browser execution](browser-test-run.txt), [acceptance checklist](../../../docs/DEMO.md) | Production Chromium and Firefox runs and remaining field gates |

The desktop map was checked at 1440×900. Mobile view and 200% text-size checks used 390 px and 360 px browser emulation. Chromium was used for captured screenshots, airplane-mode cold reload, and offline print preview. Firefox covered the shared planner, health, community and local publication journeys. Physical-device behavior, cellular coverage, print hardware, clinical approval and Bengali review remain open.

DM Sans is included via Fontsource under its bundled Open Font License. Noto Sans Bengali is locally bundled with its distribution copyright and Open Font License in [NOTO-LICENSE.txt](../../public/fonts/NOTO-LICENSE.txt). Cartography was drawn from the supplied synthetic graph and does not include licensed third-party geographic layers or owner-only reference imagery.

## Independent checks
The final Playwright run passed 31 cases with 9 planned Firefox skips and zero failures. The read-only report print CSS, scenario-specific facility CSV and last successful health record across an offline reload are included.

| Command | Result |
|---|---|
| `npm ci` and `npm run build` in `app/` | Clean install, TypeScript check and production build passed |
| `npm test` in `app/` | 68 passed, including 46 frozen fixture cases and live Python reference parity |
| `python3 -m unittest discover -s tests -v` | 21 passed |
| `node --test reference-code/connectivity.test.mjs` | 7 passed |
| `python3 scripts/smoke_reference_api.py` | Both versions served four valid manifest/blob pairs and real health. Server shutdown produced connection failure. |
| `npm audit --audit-level=moderate` in `app/` | 0 vulnerabilities reported |
| `python3 scripts/verify_pack.py` | 78 matched before coding. At handoff only the intentionally updated root README differs, with the original recoverable from the initial commit. |
