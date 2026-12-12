# 08 — Failure-mode and fallback matrix

P0 = demonstration acceptance gate. P1 = pilot dependency; demonstrate labelled limitations, not invented operational capability. Owners: APP=software, DATA=authorized verifier, CLIN=medical staff, ADMIN=health authority, COMMUNITY=locally arranged support.

| ID | Failure | Required behavior / remaining limit | Owner |
|---|---|---|---|
| N01 | Browser online but API down | Probe fails, distinguish unreachable, cached app continues; no fake success | APP P0 |
| N02 | Mobile data off / voice possible | Offline data; voice availability user-known, not inferred | APP P0 |
| N03 | No cellular signal | Stored directory; no call/SMS/SOS transmitted | APP P0 |
| N04 | Captive portal / wrong JSON / wrong nonce | Unverified response, no synced timestamp advance | APP P0 |
| N05 | Slow / timeout / flapping | Abort, backoff, show reason, ignore old response | APP P0 |
| N06 | Server returns 401/403/500 | Reason, local cached use, no retry storm | APP P0 |
| N07 | First ever offline | No app unless shell installed; physical fallback, document limitation | COMMUNITY P0 |
| N08 | Shell cached, no dataset | No-package screen, do not invent data; printed fallback | APP P0 |
| N09 | SW unsupported / insecure origin | Browser mode, honest no offline readiness, secure context help | APP P0 |
| N10 | Storage quota/eviction/private mode | Preserve old package if possible, export/re-download, no false 'ready' | APP P0 |
| N11 | Corrupt/truncated/hash mismatch | Reject staged package, old active remains; if no valid copy show fallback | APP P0 |
| N12 | Unsupported schema / app update | Compatibility guard, previous version, controlled reload | APP P0 |
| N13 | Two tabs update / out-of-order response | Version CAS, ignore stale job, atomic active pointer | APP P0 |
| N14 | Server restart | Reconnect and verify, immutable snapshot preserved | APP P0 |
| N15 | GPS denied/error/no location | Manual village search, no forced permission or exact address | APP P0 |
| N16 | Phone lost/dead/no smartphone | Previously distributed physical card/community plan; no software guarantee | COMMUNITY P1 |
| D01 | Unknown/stale/conflicting field | No confirmed eligibility, show uncertainty and source/time | DATA P0 |
| D02 | Incorrect facility coords / duplicate ID | Reject/quarantine, no routing until corrected | DATA P0 |
| D03 | No facilities / all unavailable | No records vs no eligible distinct; no fabricated route | APP P0 |
| D04 | Future/missing timestamp / clock skew | Reject/unknown; distinguish as-of and observation | DATA P0 |
| D05 | Missing population / zero total | Demo reject; future exclude unknown from weighted denominator visibly | DATA P0 |
| D06 | Concurrent conflicting edits | Draft conflict review, no silent overwrite, audit | DATA P0 |
| D07 | New critical stockout after sync | Cached records not live; event update and reverify if authorized | DATA P1 |
| D08 | Contact unanswered / invalid | Informational record only, no guarantee, do not delay care | ADMIN P1 |
| R01 | ASV stockout | Overlay affects ASV/advanced/renal, recompute alternatives and counts | APP P0 |
| R02 | Ventilator nonfunctional | Advanced affected, ASV unaffected if requirements otherwise met | APP P0 |
| R03 | Dialysis unavailable | Renal tier only affected | APP P0 |
| R04 | Power/oxygen/airway/staff/receiving failure | Recompute relevant eligibility, do not infer actual clinical capacity | APP P0 |
| R05 | Hospital closure | All tiers excluded; physical route still possible but no confirmed care | APP P0 |
| R06 | Bridge closes both directions | Risk group closure, shared dependencies visible, no fabricated detour | APP P0 |
| R07 | Directed roads / inaccessible village | Use directed graph; no path null, explain graph limitation | APP P0 |
| R08 | Flood slowdown/edge closure | Explicit assumed scenario, not live forecast | APP P0 |
| R09 | Nearest facility outside district | Include candidate cross-boundary buffer for real imports | DATA P1 |
| R10 | Equal times, exactly threshold | Deterministic tie, <= inclusive, no rounded-time classification | APP P0 |
| R11 | Multiple simultaneous failures | Compose overlays, baseline immutable, scenario ID in exports | APP P0 |
| R12 | Wrong or outdated road data | Source/date and validation required, no true travel time promise | ADMIN P1 |
| R13 | Ambulance absent / multiple patients / no beds | Record known service/receiving state; human dispatch/triage, no queue prediction | CLIN P1 |
| O01 | No candidates / budget 0 | Valid baseline result, zero upgrades, no invented recommendation | APP P0 |
| O02 | Equity bound infeasible | Explain infeasible, allow adjustment, not silent relaxation | APP P0 |
| O03 | Optimization too large / cancel | Bounded exact cap, worker cancellation, honest error/status | APP P0 |
| O04 | Candidate fails in scenario | Failure override wins, no assumed stock guarantee | APP P0 |
| C01 | Unnoticed/painless/no marks/delayed symptoms | Awareness and urgent assessment, cannot detect or exclude asymptomatic bite | CLIN P0 |
| C02 | Severe breathing difficulty / unconscious | Emergency medical help regardless of cause; no autonomous destination | CLIN P0 |
| C03 | Low literacy/other language/disability | Clear visual/text, bilingual draft, accessible print, local review | APP P0 / CLIN P1 |
| C04 | Patient alone/child/pregnant | General urgent-care information, no condition-specific diagnosis, local support | CLIN P1 |
| C05 | Traditional remedy / snake capture | Reviewed awareness discourages delay and unsafe handling | CLIN P0 |
| C06 | Printed card stale | Date/version, replace on authorized update, no wait for confirmation | ADMIN P1 |
| C07 | Scenario leaks into directory | Hard isolation test; no simulated availability in community card | APP P0 |
| C08 | False SOS / misuse | No dispatch/alert feature; no patient tracking or phone data | APP P0 |
| S01 | Malicious import XSS/CSV injection/path traversal | Strict schema, safe text, sanitization, path allowlist | APP P0 |
| S02 | Unauthorized mutation / deployment | Local-only demo, no public writes, pilot gate disabled | APP P0 |
| S03 | Lost data / unexpected crash | Last valid snapshot preserved, reset explicit, export backup | APP P0 |
