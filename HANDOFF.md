# Readiness Atlas handoff

P02 passes. The planner is recovered from the interrupted changes. Current source checkpoint is the commit containing this handoff. See `git log -1 --oneline` for its exact hash. Reference PDFs and private assets remain local and excluded. Clinical distribution remains locked.

Run from `app/` with Node 22: `npm ci`, `npm run build`, `npm run preview`. Open http://127.0.0.1:4173. Engine tests use `npm test`; after building use `npm run test:browser`.

P03 in progress. Keep local package state separate from fixture seeds and hypothetical planning overlays. See `STATUS.md` for test results and `PROGRESS.md` for the next phase.
