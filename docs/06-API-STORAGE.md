# 06 — Local API and storage contracts

All endpoints same origin, content type application/json (except immutable bytes). Local demo server loopback by default, no external account. GET public read-only synthetic. In demo, editing is an IndexedDB workspace; only explicit publish creates new *local* synthetic version; server's seed fixtures remain immutable. For real sync demonstration server can publish a new prebuilt synthetic revision via owner-only local CLI (not unauthenticated POST). Static fallback build may omit server mutations entirely, but health and real package retrieval must work when local server is running. Never make health return success from cache. `contracts/` provides example shapes; not a running API.

| Endpoint | Contract |
|---|---|
| GET /api/health?nonce=... | 200 validated JSON, echo nonce, no-store; failure distinguish timeout/status/invalid body |
| GET /api/datasets | list of dataset IDs, label, mode, available version; no-store |
| GET /api/datasets/:id/manifest | version, schema_version, min_app_schema, mode, as_of, asset entries byte lengths/digests and immutable same-origin paths; no-store; 404 if unknown |
| GET /api/snapshots/:sha256.json | exact immutable UTF-8 bytes, hash matches manifest; ETag/hash immutable, safe path whitelist, no arbitrary file read |
| GET /api/assets/:sha256 | optional content addressed approved local assets, strict allowlist and size cap |
| POST /api/pilot/drafts etc. | FUTURE ONLY, disabled in demo; authenticated reporter submits, verifier approves, publisher versions, If-Match revisions, idempotency keys, audit; no fake auth |

Standard error envelope `{error:{code,message,request_id,retryable}}` with appropriate HTTP code. No secrets, stack traces or personal identifiers. Validate IDs, length, content type, schema version and same-origin paths; reject traversal, XSS payloads, arbitrary remote URLs. Set CSP to self (allow local blob/object URL only where required), no external scripts, secure headers; use safe text rendering, no dangerouslySetInnerHTML. No tracking or telemetry by default. No user location persistence. Demo edit history stored locally, clear via explicit reset. Production future auth/server-side authorization, CSRF controls, rate limits, backups, signed manifests and audit retention policy. No public release without owner and clinical approvals.

## IndexedDB design
`readiness-v1` stores: snapshots key dataset+digest immutable bytes/parsed validated data; manifest key dataset+version; active key dataset -> digest; previous pointer; staging key job ID; verificationDrafts keyed snapshot+field+local revision; auditLocal; scenarioRecipes; prefs (language, thresholds, selected village); computeCache keyed version/tier/threshold/scenario/engine. Atomic pointer + metadata transaction; never mutate original snapshot. Keep previous validated, reset only explicit. Save imported snapshot only after validation. Version migration copy-on-write with backup and failure rollback. On storage unavailable, warn and allow online in-memory read-only; not 'offline ready'. `localStorage` only trivial theme/last screen preference if needed, no authoritative records. Browser private mode eviction warning and export fallback.

## Worker protocol
Request `{request_id,kind:'analyze'|'optimize',snapshot_digest,dataset,params}`; response `{request_id,snapshot_digest,ok,result|error,elapsed_ms}`. Validate on both sides; no arbitrary eval. Cancel previous job by cooperative abort or terminate worker, ignore response when current ID/digest differs. UI never renders mixed scenario results. Derive map and reports from same result object. Timing measured from monotonic clock, report p50/p95 locally. For large data, precompute matrices, chunk worker or backend optional. Export consistent snapshot hash in all reports. API failure should not block local computation.
