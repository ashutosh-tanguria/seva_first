# Readiness Atlas

An offline-first local demonstration of the Snakebite Referral Readiness Map. Explore the genuine Ghatal area map, use English, Bengali, or Hindi community and field tools, and evaluate synthetic referral coverage, disruptions and upgrades. Clinical distribution is locked.

## Run locally

Use Node 22.12 or newer within Node 22.

```sh
cd app
npm ci
npm run demo
```

- [Community](http://127.0.0.1:4173/community) for the map, healthcare locations, awareness and offline access.
- [Field tools](http://127.0.0.1:4173/field) for saved demonstration records and a bilingual printable card.
- [Planner](http://127.0.0.1:4173/planner) for Ghatal geography, synthetic coverage, scenarios and optimization.
- [Offline packages](http://127.0.0.1:4173/offline) for reachability, package installation, rollback, repair and reset.

The packaged web release starts with `node web/app/server/index.mjs` and requires no dependency install. Build a fresh release after the web and Android builds with `app/scripts/package-release.sh`.

[Setup and troubleshooting](app/README.md) · [Conclave walkthrough](docs/DEMO.md) · [Handoff](HANDOFF.md) · [Release evidence](app/docs/evidence/experience/README.md) · [Android](android/README.md)

Real location and district-listed phone data are documented in the [geography source notes](docs/GEOGRAPHY.md). Readiness and population results come from the four synthetic fixtures. The owner’s presentation and research remain local under `reference/`. The supplied historical README is available at `git show b7498cc:README.md`. The original integrity manifest and reference fixtures, schemas and oracle are preserved.
