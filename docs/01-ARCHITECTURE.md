# 01 — Architecture and engineering decisions

## Stack
React + TypeScript + Vite, accessible components, SVG/Canvas renderer (SVG for small schematic fixture, optional Leaflet local GeoJSON for real coordinates), CSS variables and a few lean chart primitives. Use local fonts (system fallback permitted; optionally properly licensed bundled Inter/Noto Sans Bengali), icons as locally bundled SVG. Node 22+ lightweight HTTP server (Express or built-in HTTP, choose one), static dist plus /api health and snapshot routes, no cloud dependency. Python oracle is not an online dependency; port the deterministic core into TypeScript and compare. Python geodata import CLI (optional pilot) uses OSMnx/GeoPandas with pinned versions only when real sources are acquired. IndexedDB for client snapshots, Cache Storage for app shell and static files; no reliance on localStorage for large payloads. Vitest + Playwright. No paid API, AI provider, Docker, Kubernetes or map tile service required. Local server bound 127.0.0.1 by default; production static + API must share origin. Secure context (localhost or HTTPS) required for PWA. Explicitly support browser mode when install prompt unavailable.

```mermaid
flowchart LR
  F[Facility directory + authorized survey] --> V[Verification & provenance]
  O[Road graph / licensed OSM extract] --> G[Directed weighted graph]
  P[Village population] --> N[Village & population dataset]
  V --> S[(Immutable versioned snapshot)]
  G --> S
  N --> S
  S --> W[Worker: readiness + routing + coverage]
  W --> A[Planner: baseline map & reports]
  S --> H[Hypothetical scenario overlay]
  H --> W2[Worker: scenario analysis & optimizer]
  W2 --> L[Planner scenario lab only]
  S --> D[Read-only directory projection]
  D --> I[Offline package + IndexedDB]
  I --> C[Community view + printed card]
  U[Authorized update draft] --> V
  V --> S
  S --> M[New manifest & snapshot version]
  M --> I
```

Single source of truth = published immutable snapshot with dataset ID, as-of, policy version, data provenance and exact content digest. User preferences and planner scenario overlay are separate objects. New version creates a new snapshot, not destructive update; use transactional active-pointer switching. No shared mutation across worker jobs. `baseline` is original selected snapshot; draft scenarios can be saved as scenario recipes, never as facts. Community projection explicitly derives only from published baseline. Every export contains dataset, mode, snapshot version, as-of, planning thresholds and scenario ID if applicable. Store app schema version separately from data schema version.

## Code structure (target)
```
app/
  src/{app,components,features,domain,worker,storage,network,i18n,styles}/
  src/domain/{schema,readiness,graph,coverage,scenario,optimizer,report,community}.ts
  src/features/{planner,facilities,villages,scenarios,optimizer,offline,community,reports,about}/
  src/worker/compute.worker.ts
  src/network/{probe,snapshotClient,syncController}.ts
  src/storage/{idb,migrations,packageManager}.ts
  public/{icons,fonts,awareness,fixture-assets}/
  server/{index,snapshotStore,health,validation}.ts
  tests/{unit,integration,e2e}/
  docs/evidence/
```
Use React Router or equivalent, base path documented. All client routes must reload directly online and offline. Service worker precache generated build assets (hashed files) and mandatory offline help; offline navigation fallback to cached shell only for app routes. Never cache health, auth, mutation or manifest responses in service worker. Snapshot downloads validated before activation. Use worker request IDs and snapshot version on every result; ignore stale requests, cancel or terminate expensive jobs. Cache only derived results keyed by dataset/digest, thresholds, policy version, scenario hash, candidate IDs, compute version. No cross-dataset leakage.

## Modes and trust boundaries
- Demo mode: default, synthetic datasets and local editor, obvious persistent warning. Local operator may publish a NEW synthetic snapshot, review conflicts, reset. Role selector is clearly a demo control, not authentication; no public write endpoints. Use same-origin loopback only; static hosting read-only demo with no mutation endpoint.
- Pilot mode: disabled by default. Requires separate data ingestion gate, authenticated role-based access (facility reporter, verifier, publisher, read-only planner, anonymous approved directory reader), permission, approvals, clinical definitions, secure deployment, audit/revocation and approved contacts. Do not enable by flipping a front-end flag. API design anticipates it, no fake security.
- Community: no scenario controls; no patient profile, location history, diagnosis, symptom score, emergency dispatch. GPS optional, explicit and ephemeral; never automatically call or upload. No real routing guidance to patients. Use record list and general map as informational context; medical personnel choose destination. Planner route geometry only in planner view, not turn-by-turn community.

## Operational envelope
Target user's low-resource laptop: ~7 GB RAM, Intel integrated graphics, physical Android browser. Start with 45 villages, 7 facilities, 3 candidate upgrades; p95 interactive map update target <200 ms and calculation <1 s on local benchmark (measure, not assert); exact demo caps <=15 candidates, <=12 scenarios. Worker keeps UI responsive; cancel/timeout label. Larger road graph preprocessing offline, multi-source reverse Dijkstra / matrix caching, use a solver for bigger optimization, report optimality gap, never label timed-out heuristic optimal. No network requirement for core after initial install. Maintain small asset budget (<10 MB shell goal, <5 MB demo data target), no heavy tile rendering at rest. Respect reduced motion. Browser support Chromium desktop/Android and Firefox browser mode; test what is actually available.
