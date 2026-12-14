# Readiness Atlas 0.2.0 handoff

The local competition release starts at [Community](http://127.0.0.1:4173/community), [Field tools](http://127.0.0.1:4173/field) and [Planner](http://127.0.0.1:4173/planner). Clinical distribution is locked.

## Run and recover

From the repository root, run `npm --prefix app ci` followed by `npm --prefix app run demo`. To use a packaged release, run `node web/app/server/index.mjs` from the extracted directory. If port 4173 is occupied, use a free port through `ATLAS_PORT` or stop the existing Atlas service. Use the same port and browser profile for offline preparation and testing.

Open Community and wait for **Ready offline**. The app shell includes the Ghatal map. **Map → Save area map** retains an extra validated copy. **Field tools → Save sample village information** installs the synthetic Atlas directory. **Offline packages** has repair, v2 synchronization, rollback, backup and reset. To simulate the v2 publisher, stop v1 and launch with `ATLAS_VERSION=2 npm --prefix app start`.

For the demonstration, see the [Conclave walkthrough](docs/DEMO.md), [source notes](docs/GEOGRAPHY.md), [Android build](android/README.md) and [release evidence](app/docs/evidence/experience/README.md). The branch is `codex/atlas-experience`. Main keeps the previous release at `7e58d11`.

## Clinical and field gates

The Ghatal map has genuine geography, two district-listed hospital directory contacts and unknown operational readiness. Real population, capability and timed-trip inputs require authority approval and verification. The four simulated models remain separate. The registry is a local synthetic approval workflow. An operational pilot still needs authenticated multi-user administration, secure publication, and an approved data maintenance owner.

Physical Android, actual dialer and voice service, local lived GPS conditions, paper printing, representative participant studies, and medical and native-speaker approval of the Bengali and Hindi drafts remain pending. The debug APK was built locally. Optional browser text-to-speech does not assume Bengali or Hindi device voices are installed and always keeps readable text visible. The geographic package follows app releases. Publisher v1/v2 synchronization and rollback are verified for synthetic datasets; Field local drafts and publications remain browser-local with no remote submission backend.

## Verified release

The production matrix passed 40 browser checks on Chromium and Firefox with 12 intentional single-browser skips and 0 failures. The engine, oracle and connectivity suites passed 73, 21 and 7 checks. The read-only publisher and v1/v2 recovery were exercised. The bilingual quick card is one A5 page, verified in Chromium print preview after disconnecting the browser. The [execution log](app/docs/evidence/experience/test-run.txt) and [release evidence](app/docs/evidence/experience/README.md) record the verification runs.
