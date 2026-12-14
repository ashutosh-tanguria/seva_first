# Build status

- Release: P06 complete. Local synthetic exhibition demo at http://127.0.0.1:4173.
- Stack: Node 22.22.1, React 19.3.1, TypeScript 5.9.3, Vite 7.3.8, Vitest 5.1.2.
- Evidence: [production browser execution and attachments](app/docs/evidence/README.md).
- Clinical distribution remains locked. Physical-device, cellular, print-hardware and field validation remain open.

| Phase | Status | Verification |
|---|---|---|
| P00 | Complete | All 78 distributed files matched before work. Final pack check flags only the intentional README release update. |
| P01 | Complete | 68 TypeScript tests now pass, including the unchanged 46 frozen fixture checks and live oracle parity. The independent oracle passed 21 tests. |
| P02 | Complete | Production Chromium and Firefox planner, map, filters, directed paths, scenario, optimizer and report workflows passed. |
| P03 | Complete | Real outage and recovery, v1→v2, interrupted sync, corruption, rollback, cache repair and restart tests passed. Reference connectivity 7/7. |
| P04 | Complete | English/Bengali directory, synthetic verification publication, scenario isolation and mobile emulation validated. Offline A4/A5 PDFs and Chrome Print Preview inspected. |
| P05 | Complete | Clean install, production build, npm audit and two-engine browser regression. Final run 31 passed, 9 planned Firefox skips, 0 failures. |
| P06 | Complete | Local startup, demo reset, evidence index, short jury guide and handoff checked. |

Physical or operational tests require current verified facility data, medical and language review, and authorization. Legacy source figures remain separate from the synthetic population and coverage calculations.

## Experience upgrade

Baseline `7e58d11` preserved on main. Work proceeds on `codex/atlas-experience`: validate the geography layer, redesign the community and planner workspaces, then package and verify the web and Android releases. Pack verification reported the pre-existing distributed README mismatch only. The original README in `b7498cc` matches the manifest. Baseline checks passed 68 TypeScript, 21 oracle and 7 probe tests.

Release 0.2.0 built and verified. The full two-browser run passed 40 checks with 12 planned Chromium-specific skips in Firefox and 0 failures. The engine suite passed 73, the independent oracle 21, the probe suite 7, and reference v1/v2 API smoke passed. npm audit reported 0 vulnerabilities. Added Hindi community/field/map support, optional non-autoplay browser speech aid, Community readiness status guide, inline Field verification with observation notes and local audit export, Ghatal map legend, and plain-language Planner summaries. The debug APK builds and release tarball checksums verify cleanly. Physical Android and clinical/language field validation remain pending. See [release evidence](app/docs/evidence/experience/README.md).
