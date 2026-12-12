# 09 — Test and acceptance protocol

The bundled Python oracle is already tested (see PACK-VERIFICATION.md); these are requirements for the future app, not completed app tests. Use unit tests for TypeScript core, server/IDB integration tests and production-browser Playwright. Keep test names tied to IDs below. Run independent Python oracle against original fixtures; don't alter expected results to pass. Add property tests with seeded randomized inputs (population conservation, monotonic threshold, scenario closure cannot improve shortest path, uncertain records never counted confirmed). Report exact test count, command, environment and failures. Mock external networks only for fault injection; successful data/health must be genuine local server. Verify actual screenshots and exports.

| ID | Test | Pass criterion |
|---|---|---|
| E01 | Hero fixture route | 900/2100/3900s for A/B/C; 35 ASV, 65 advanced; both uncertain_within at 30/60, no clinical destination |
| E02 | Threshold | exact 35min inclusive; 34min no confirmed; 20/30/45/60 chart monotonic |
| E03 | Data states | unknown/stale/conflict/future/missing source/old unavailable handled per engine |
| E04 | Six village stockout | before 5/6 and after 2/6; V3 no confirmed alternate, not graph-disconnected; correct route geometry; reset exact baseline |
| E05 | Bridge group | both direction closures; B/C unreachable in hero, A remains uncertain; no fabricated detour |
| E06 | Optimizer | A+B 14k, A+C 10k, B+C 15k; B+C nominal, A+C robust under B failure |
| E07 | Budget and equity | k=0, insufficient budget, min priority bound infeasible, stable ties |
| E08 | Graph invalid | duplicate, bad endpoint, negative/NaN weight, no edges, one-way, equal cost |
| E09 | Combined failures | closure + power + candidate upgrade; failure override, no mutation, fresh worker job |
| E10 | Reports | same totals/threshold/snapshot, unique union population, no cross-scenario contamination |
| E11 | Map interaction | actual edge route, legend matching, zoom/reset/select, list fallback, no floating route endpoints |
| E12 | Registry edit | draft/review/publish new synthetic local version, conflicting edit visible, old version intact |
| E13 | Community isolation | capture directory/card hash before scenario, simulate all failures/upgrades, compare unchanged content/hash (ignore generated-at only) |
| E14 | Health real | reachable with valid nonce; actual server stop yields unreachable even if browser online; no cache hit |
| E15 | Health invalid | timeout, 503, 401, HTML captive portal, wrong nonce/service/schema, out-of-order result |
| E16 | Install | shell active, download validated package, readiness truthful; no external requests required |
| E17 | Offline reload | context.setOffline(true), hard reload installed planner/community and deep route, search, graph, scenario, optimizer, print all work |
| E18 | Fresh offline | fresh uncached browser cannot load; cached shell without pack gives clear physical fallback, never fabricated data |
| E19 | Sync rollback | interrupt download/hash mismatch/schema mismatch/asset missing; old active intact; no last-sync advance |
| E20 | Version transition | valid newer package, atomic activation; old verification dates unchanged; prior version rollback labelled |
| E21 | Storage | simulate quota/eviction/unsupported IDB; no false ready; import/export validated backup |
| E22 | Concurrency | two tabs, out-of-order jobs, lock/CAS, no mixed snapshot/version |
| E23 | GPS | denied/no GPS, manual search still works; no real location persisted |
| E24 | Community safety | urgent known/suspected bite message visible in first viewport, no diagnosis/dispatch/call fake numbers; no symptoms route logic |
| E25 | Print | A5/A4 actual print preview, watermark and dates each page, Bengali shaping, grayscale, no clipped lines |
| E26 | Mobile accessibility | 360/390px, 200% text zoom, keyboard focus, list/map parity, contrast, no horizontal overflow |
| E27 | Security | unsafe CSV formula, XSS labels, path traversal, malformed JSON/oversize, no public write endpoint or patient tracking |
| E28 | Performance | measure worker and map p50/p95 with atlas fixture, long jobs cancellable, no UI freeze; record hardware |
| E29 | Production build | clean install, typecheck, lint, tests, build, production localhost smoke; startup instructions reproduce |
| E30 | Evidence | actual screenshots and logs, original prototype claims separate; no operational claim or unsupported test count |

Use `fixtures/connectivity-cases.json` and `fixtures/sync-cases.json` as test matrices. Add browser journeys: (1) atlas select village/tier/threshold/report; (2) stockout/bridge reset, inspect routes; (3) optimizer nominal/robust/budget; (4) registry synthetic draft publish, compare directory; (5) install, server stop + actual offline cold reload; (6) corrupt update + rollback, network recover; (7) mobile manual village + awareness + print. Use Chromium and Firefox if supported, document unsupported SW/install behavior and physical Android test separately. Capture screenshots at 1440×900 and 390×844; review actual visual results, not just pass assertions.

Definition of done: P0 features implemented, all P0 tests passing or explicit release blocker, working localhost production demo without API keys, correct source claims, offline cold reload and server failure evidence. Field validation, native speaker review, clinical approval and permission never implied by software tests.
