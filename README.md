# Snakebite Referral Readiness Map — Codex Agent Pack

**Build target:** polished, offline-first, installable healthcare planning PWA for an exhibition demonstration. Source of truth: `reference/FINAL-PRESENTATION.pdf` (8 slides). Proposed pilot: Ghatal subdivision, Paschim Medinipur, subject to authorization. This pack is a build specification, runnable calculation oracle, deterministic test datasets, design direction and reference material — not a completed website or operational clinical service.

## Start here
1. Extract the ZIP into a new empty project folder. Open that folder in VS Code / Codex.
2. Read `AGENTS.md`, `START-CODEX.md` and `docs/00-SOURCE-AND-SCOPE.md` first. Paste the prompt from `START-CODEX.md` into Codex. It should build the app in the extracted workspace, preserving this pack.
3. Run `python3 -m unittest discover -s tests -v` to establish the reference baseline (Python 3.10+; no external Python packages). Run `python3 oracle/engine.py fixtures/hero-routing.json --tier advanced --threshold 60` for a sample result. `python3 oracle/engine.py fixtures/optimization-five.json --optimize 2` gives B+C / 15,000.
4. Open `design/SHOWCASE.html` in a browser for the static design reference; it is explicitly not a functioning app. `design/tokens.css` is the initial visual language, not a mandate to clone a wireframe. Read `docs/02-UI-UX.md` before building screens.
5. Follow the phase gates in `docs/10-BUILD-PLAN.md`. The final built product must work on localhost without internet after install and have an honest fresh-offline fallback.

## File map
| Path | Purpose |
|---|---|
| AGENTS.md / START-CODEX.md | Binding agent rules and single build prompt |
| docs/00–12 | Traceability, architecture, UX, algorithms, network, data, API, safety, edge cases, tests, phases, demo and fieldwork |
| fixtures/*.json | Four separate invented graphs; expected numerical results; connectivity and sync cases |
| schemas/ | JSON Schema contracts (supplement semantic validation) |
| oracle/engine.py | Independent, pure Python planning reference implementation |
| tests/test_oracle.py | Executable reference tests; not UI or production validation |
| contracts/ | API and snapshot examples |
| design/ | Original static product art direction, tokens, graph diagrams |
| reference/ | Final PDF, page renders, original prototype, supporting report and approved-for-review visual assets |
| templates/ | Fieldwork and operational templates; blank, no invented verified data |
| scripts/ | Reproduce fixtures, verify assets and pack |
| PACK-MANIFEST.sha256 | Integrity manifest for distributed files |

## Additional runnable references
- `node --test reference-code/connectivity.test.mjs` — actual probe logic with injected failure cases, including timeout and stale response ordering.
- `python3 scripts/smoke_reference_api.py` — real loopback HTTP probe, manifests, immutable blob checks, version 1 → 2 update and server shutdown.
- `python3 oracle/demo_server.py --port 8765` — standalone reference API (read-only; not the app). Restart with `--atlas-version 2` to expose a genuine changed synthetic snapshot. The v2 fixture changes F2's ASV record and preserves other observation times; use this to exercise sync. No real stock change.
- `python3 scripts/verify_pack.py` — verifies every distributed file against the manifest.

## Facts that must remain separate
- Original proof of concept: reported 7 synthetic facilities, 45 villages, 151,476 people; 77,567 beyond ASV threshold and 15,091 beyond ventilation threshold; 2 old facility records. Old code is not supplied, so these are source-reported, not independently reproduced.
- New `atlas-45` graph: 45 invented villages / 7 invented facilities / different population and metrics. Compute them; never label this as the original prototype or Ghatal survey.
- Three smaller slide fixtures: hero-routing, stockout-six, optimization-five. Each has a distinct dataset ID and independent totals.
- Real geography, operational readiness and clinical distribution require permission, verified sources, licensing and field review. No live stocks, actual patients, real referrals or dispatch in this build.

## Product boundary
No API keys, paid services, accounts, cloud infrastructure or LLM needed for the core demonstration. Choose an installable web app over separate native Android development. Final app still needs to be implemented by Codex; only the independent oracle, fixtures and design reference are included. See `docs/12-REFERENCES.md` for provenance and references.
