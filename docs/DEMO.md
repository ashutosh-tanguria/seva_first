# Conclave demo

**Readiness Atlas · Synthetic exhibition release**

## Prepare

- Start the production demo from [the app README](../app/README.md). Use a stable browser profile and port for the whole demo.
- Save Atlas v1 and check that both the shell and package say **ready**. Keep the bilingual [A4](../app/docs/evidence/experience/village-card-a4.pdf) or [compact A5](../app/docs/evidence/experience/village-card-quick-a5.pdf) card and [offline screenshots](../app/docs/evidence/experience/README.md) available as backup.
- Open the planner and community in separate tabs. In Chromium, DevTools → Network → **Offline** can simulate loss of network on the community tab.

## Four-minute walkthrough

| Step | Demonstrate |
|---|---|
| Ghatal geography | Open Planner, search a mapped locality and inspect road connectivity. Switch to Coverage map for the synthetic dataset. |
| Hero / routing | Select Antivenom at 30 min. The diagram shows the 15-minute uncertain observation and the 35-minute confirmed antivenom path. Select Ventilation at 60 min to show the confirmed 65-minute advanced-care path. The thresholds represent planning assumptions. |
| Atlas / 45 villages | Select a village and a facility. Show reachability, dated capability records and alternative routes. Switch to a capability layer or change the analytical threshold. |
| Stockout / 6 villages | In **Scenario lab**, select F1 stockout. The engine changes confirmed coverage from **5/6 to 2/6**. Inspect V1’s longer alternative and V3’s lack of a confirmed alternative, then reset. |
| Hero / routing bridge | Select the shared bridge closure in **Scenario lab**. B and C lose their road connection. Facility A remains reachable with uncertain readiness. |
| Optimization / 5 villages | Run the nominal exact optimizer. Compare A+B **14,000**, A+C **10,000** and B+C **15,000** unique synthetic residents. Enable robust mode to show A+C under B failure. |
| Community and Field | Turn the browser offline and reload **Map**. Then open **Field tools**, choose **V01**, open a dated facility record, switch to **বাংলা**, and open print preview. Show the physical fallback if no device, power or prior download exists. |
| Restore and sync | Restore network. Restart the local publisher using `ATLAS_VERSION=2 npm start` on the same port. Check and sync Atlas, then show the version and retained rollback. |

## Release checklist

- [x] Original eight-slide scope, four fixture boundaries and synthetic labels retained.
- [x] Directed paths, readiness and exact optimization compared against the independent oracle.
- [x] Both browser engines checked on the production build.
- [x] Chromium offline cold reload and process restart, real server outage and recovery, package and shell corruption, and rollback exercised.
- [x] English and Bengali directory, scenario-isolated card, both PDF paper sizes, and actual offline Chromium print preview verified.
- [x] Loopback-only startup, read-only server, reset, and public-safe evidence.
- [x] Android source and debug APK built. The browser and PDF evidence use desktop emulation.
- [ ] Physical Android, real cellular conditions and physical printing.
- [ ] Pilot authorization, verified field data, measured trip times, medical and Bengali review. Clinical distribution stays locked.
