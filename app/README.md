# Readiness Atlas local operation

Requires Node **22.12+ within 22**, npm, and a recent Chromium or Firefox. Python 3.10+ runs the independent oracle. No credentials, external tiles, telemetry or paid services are used by the local demonstration.

## Production demo

```sh
cd app
npm ci
npm run demo
```

`npm run demo` builds and runs the loopback server at [http://127.0.0.1:4173](http://127.0.0.1:4173). To restart with an unchanged build, use `npm start` (also available as `npm run preview`). Use `npm run dev` for Vite with the same read-only API. The service worker is enabled in the production build.

| Route | Use |
|---|---|
| `/planner` | Real Ghatal geography with mapped place search, map controls and worker-derived road distance |
| `/planner#coverage` | Synthetic coverage model, village and facility records, scenarios, optimizer and CSV, JSON and print reports |
| `/community` | English/Bengali mobile home, mapped facilities, optional location, awareness and emergency dialer link |
| `/field` | Saved synthetic village and capability records, compact A5 and detailed cards |
| `/offline` | Backend probe, package installation, backup, update, rollback and reset |
| `/evidence` | Provenance, assumptions and pilot dependencies |

## Offline setup and updates

1. Visit `/community` and wait for **Ready offline**. The app shell includes the Ghatal map. **Map → Save area map** also keeps a separate validated offline copy. For a synthetic directory, open `/offline`, select **Atlas / 45 villages**, and choose **Download demo pack**. Wait for **Offline shell ready** and **Offline package ready**.
2. On the same origin and browser profile, open or reload `/community#map` and `/field` after loss of connectivity. Cards and the local engines work from stored data. A new browser, port, profile, or evicted cache requires installation again.
3. For the deterministic update, stop v1 with Ctrl+C and run `ATLAS_VERSION=2 npm start` on the same port. Choose **Check and sync package**. **Use previous publisher version** lets you show rollback. Recovery probes retry a previously installed Atlas package.
4. **Reset local demonstration** clears this browser’s packages, drafts, history and community preferences after you choose **Clear local demo data**. Keep the current browser origin to retain the shell. For a full v1 reset, restart `npm start` without `ATLAS_VERSION=2` and download again. Export a publisher backup first if needed.

Demo registry updates require the corresponding saved package. In **Facilities**, select a facility, validate a draft, approve the demo review and publish. The new local synthetic version stays in this browser and is kept separately from publisher packages. **Offline packages** can switch between them. Field tools read only the active published Atlas package. Scenario overlays never feed it.

## Troubleshooting

- If port 4173 is occupied, run `ATLAS_PORT=4180 npm start` and open [port 4180](http://127.0.0.1:4180). Changing the origin starts a separate offline workspace.
- If the shell reports an integrity failure, keep the matching production server running and use **Repair offline shell**. If an update is waiting, use **Activate app update**, then **Reload updated app**.
- If the first-ever visit is offline or storage was cleared, use previously distributed physical information and locally authorized arrangements. Cached information carries the snapshot and observation dates.
- To print a card, open **Field tools**, select a village → **Compact card** or **Print village card** → paper size and languages → **Print or save PDF**. Leave browser scale at default and disable browser-added headers and footers if desired.
- Stop the local server with Ctrl+C. A stopped server is expected to produce **Backend unreachable**; saved information remains available.

## Tests

```sh
npm test
npm run build
npx playwright install chromium firefox
npm run test:browser
npm audit --audit-level=moderate
```

Stop any app instance on port 4173 before Playwright, which launches its own production server. Set `ATLAS_EVIDENCE=1` to capture screenshots and PDFs in `docs/evidence/experience`. The default outputs stay in `test-results/`. The [evidence index](docs/evidence/README.md) records results and test boundaries.

See [geography sources](../docs/GEOGRAPHY.md), [Android build instructions](../android/README.md), and the [release handoff](../HANDOFF.md).
