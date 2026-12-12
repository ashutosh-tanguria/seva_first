# Readiness Atlas handoff

P02 passed and was pushed as `a82fb7a`. P03 was pushed as `f1118dc`. P04 was pushed as `b970b09`. P05 passed 29 browser checks and 68 unit tests. The planner is recovered from the interrupted changes. Current source checkpoint is the commit containing this handoff. See `git log -1 --oneline` for its exact hash. Reference PDFs and private assets remain local and excluded. Clinical distribution remains locked.

Run from `app/` with Node 22: `npm ci`, `npm run build`, `npm run preview`. Open http://127.0.0.1:4173. Engine tests use `npm test`; after building use `npm run test:browser`.

Open `/offline` to save Atlas v1. Restart the local server using `ATLAS_VERSION=2 npm start` to demonstrate a publisher update. P06 is next. Finish the runbook and validate the documented startup command against the published checkpoint. See `STATUS.md` for test results and `PROGRESS.md` for the next phase.
