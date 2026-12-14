# Readiness Atlas 0.2.0 evidence

Production browser captures and generated bilingual cards from the local build. The proposed pilot map uses OpenStreetMap. The facilities on that map have unverified readiness. Planner fixtures and Field tools are synthetic. Clinical distribution is locked.

| Journey | Capture |
|---|---|
| Geographic workspace | [1440 × 900](ghatal-planner-1440.png), [directed road distance](ghatal-road-distance.png) |
| Planner engine | [Synthetic coverage](planner-desktop.png), [mobile planner](planner-mobile.png), [15/35-minute route](hero-route.png), [65-minute route](advanced-route.png), [facility capability inspector](facility-inspector.png) |
| Scenario and optimization | [Stockout at 1280 × 720](scenario-1280.png), [shared bridge closure](shared-bridge.png), [15,000-person optimal plan](optimization-1280.png) |
| Community and Field | [390 × 844 home](community-390.png), [Hindi 430 × 932](community-hindi-430.png), [Field verification 430 × 932](field-verification-430.png), [tablet](community-tablet.png), [mapped facility and published contact](facility-390.png), [Bengali 360 × 800](community-bengali-360.png), [320 × 690 large text](bengali-large-text-320.png) |
| Offline and recovery | [Bengali offline map](map-bengali-offline-360.png), [offline help](help-offline-360.png), [local backend reachable](network-reachable.png), [server stopped](network-outage.png), [v2 recovery](network-recovered-v2.png) |
| Printed cards | [Offline Chromium print preview](print-preview.png), [Compact bilingual A5](village-card-quick-a5.pdf), [full A4 directory](village-card-a4.pdf), [full A5 directory](village-card-a5.pdf) |

[Execution log](test-run.txt) and [five-sample timings](performance.json). These figures include Playwright overhead and are local interaction measurements. Physical devices and representative participants were unavailable. The dialer destination was intercepted in Chromium and no call was placed. Browser controls, keyboard operation, focus return, the map list alternative, large text, Bengali layout, permissions and offline preparation received an expert review. Native Android interactions, mobile screen reader use and physical printing remain unverified.
