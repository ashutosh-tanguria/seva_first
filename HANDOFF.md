# Readiness Atlas handoff

P02 passed and was pushed as `a82fb7a`. P03 was pushed as `f1118dc`. P04 core browser checks and offline card rendering passed. The planner is recovered from the interrupted changes. Current source checkpoint is the commit containing this handoff. See `git log -1 --oneline` for its exact hash. Reference PDFs and private assets remain local and excluded. Clinical distribution remains locked.

Run from `app/` with Node 22: `npm ci`, `npm run build`, `npm run preview`. Open http://127.0.0.1:4173. Engine tests use `npm test`; after building use `npm run test:browser`.

Open `/offline` to save Atlas v1. Restart the local server using `ATLAS_VERSION=2 npm start` to demonstrate a publisher update. P05 is next. Test corruption, multi-tab changes, storage failure and performance, and capture the ready-to-present journeys. See `STATUS.md` for test results and `PROGRESS.md` for the next phase.
