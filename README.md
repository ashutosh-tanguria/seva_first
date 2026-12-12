# Readiness Atlas

The Snakebite Referral Readiness Map for West Bengal is an offline-first, synthetic planning demonstration. It includes a directed road map, dated capability records, failure scenarios, exact resource allocation, and an English/Bengali community directory with printable village cards. Clinical distribution is locked.

## Run the competition demo

Use Node 22.12 or newer within Node 22.

```sh
cd app
npm ci
npm run demo
```

Open [Readiness Atlas](http://127.0.0.1:4173/planner). From **Offline packages**, download the default Atlas package and wait for **Offline shell ready** and **Offline package ready**. Open **Community** using the same browser profile.

- [Setup, ports and troubleshooting](app/README.md)
- [Short jury walkthrough and release checklist](docs/DEMO.md)
- [Handoff and release status](HANDOFF.md)
- [Verified screenshots, printable cards and test evidence](app/docs/evidence/README.md)

## Evidence and data boundaries

Each of the four fictional datasets has its own graph, population, verification records and results. The historical research and prior prototype remain separate from the new fixture results. The [source and scope specification](docs/00-SOURCE-AND-SCOPE.md), [safety wording](docs/07-SAFETY-AND-CONTENT.md), and [source registry](docs/12-REFERENCES.md) govern the demonstration.

The owner’s original presentation and reference material remain local under `reference/`. The distributed root README was updated for the runnable release. Its original is available as `git show b7498cc:README.md`. The original integrity manifest, fixtures, schemas and independent oracle are preserved.
