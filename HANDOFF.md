# Readiness Atlas release handoff

**Release status:** ready for the local synthetic competition demonstration. Clinical distribution is locked. Open [Planner](http://127.0.0.1:4173/planner), [Community](http://127.0.0.1:4173/community), or [Offline packages](http://127.0.0.1:4173/offline).

## Startup and recovery

With Node 22.12+ within Node 22, run `cd app && npm ci && npm run demo` from the repository root. For a previously built release, `npm start` starts the loopback server. The demo can run with venue internet disconnected after dependencies are installed. The offline browser demo requires a prior shell and Atlas package download on the same origin and profile.

The browser package manager supports validated backups, explicit rollback, local draft/publication reset and shell repair. The v2 publisher variation uses `ATLAS_VERSION=2 npm start`. Read [setup and troubleshooting](app/README.md) and the [four-minute judge walkthrough](docs/DEMO.md).

The handoff session leaves `readiness-atlas-local.service` running in the user service manager. Before manually starting or restarting a publisher on port 4173, stop it with `systemctl --user stop readiness-atlas-local`.

## Checkpoints

| Milestone | Revision |
|---|---|
| P02 planner recovery | `a82fb7a` |
| P03 reachability and offline packages | `f1118dc` |
| P04 community, cards and synthetic publishing | `b970b09` |
| P05 recovery, quality and evidence | `ce1c503` |
| P06 release | The commit containing this handoff. Use `git log -1 --oneline`. |

These checkpoints are on the authorized [GitHub repository](https://github.com/ashutosh-tanguria/seva_first). The private `reference/` materials remain available in the supplied local pack.

## Verification and limits

- The production build and 68 TypeScript tests pass, including frozen fixtures and live oracle parity. The independent Python suite passes 21 cases and the reference probe suite passes 7. The reference v1/v2 API smoke run and npm audit pass.
- Production browser verification passed 31 cases with 9 planned Firefox skips and covered scenario isolation, exports, drafts, publication, interruption, package and shell corruption, full Chromium offline reopen, v1→v2 sync, rollback and repair. See [browser execution log](app/docs/evidence/browser-test-run.txt).
- [Evidence](app/docs/evidence/README.md) includes desktop and mobile screens, a real Chromium print preview, bilingual A4 and A5 cards and action-to-visible timings measured locally.
- Physical devices, real cellular service, physical printing, authorized field data, timed trips, clinical and native Bengali review remain open. The administration workspace is a local synthetic workflow. An operational pilot requires separate secure access controls and approvals.
