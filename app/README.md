# Readiness Atlas

A local synthetic planning workspace for the Snakebite Referral Readiness Map. Node 22.12+ (within Node 22) and npm are required.

```bash
cd app
npm ci
npm run dev
```

Open http://127.0.0.1:4173. For a production preview, stop the development server and run `npm run build && npm run preview`. Run `npm test` for domain tests and `npx playwright install chromium firefox && npm run test:browser` after building for browser checks. If port 4173 is occupied, stop the process using it before starting the app. No credentials or online map services are required.

The four demonstration datasets use invented geography, facility records and populations. Clinical distribution is locked.
