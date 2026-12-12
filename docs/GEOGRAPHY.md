# Ghatal geography and sources

The local Ghatal extract covers a bounded area in Paschim Medinipur (22.605–22.735° N, 87.635–87.785° E). It is a map window for the proposed pilot. Administrative boundaries, operational readiness, populations, measured journey times and live conditions are unavailable for this geographic workspace.

| Layer | Included evidence |
|---|---|
| OpenStreetMap | 137 selected road ways, 5 river/canal ways, 16 mapped water polygons, Ghatal and Daspur, and 8 named mapped healthcare locations. Source timestamp 2026-12-12 20:00:06 UTC. |
| District hospital directory | Published institutional phone numbers for Ghatal Sub Divisional Hospital and Daspur Rural Hospital. Source checked 13 December 2026 IST. The listing does not verify phone reachability or current services. |
| Planning demonstration | Four isolated synthetic snapshots with frozen oracle results. The separate Ghatal map performs a road-distance check between localities. It does not calculate access to any actual healthcare facility. |

Source links [OpenStreetMap contributors and ODbL](https://www.openstreetmap.org/copyright), [ODbL 1.0 legal text](https://opendatacommons.org/licenses/odbl/1-0/), [Overpass API](https://wiki.openstreetmap.org/wiki/Overpass_API), [District hospital directory](https://paschimmedinipur.gov.in/public-utility-category/hospitals/).

## Rebuild the extract

```sh
python3 app/scripts/import-ghatal.py --version 2
```

Use a fresh version when bytes change. The command uses a single bounded Overpass request and checks invalid or incomplete responses before writing a region file and its pinned catalog. Use `--raw` with a saved response to reproduce an import. Keep the source and acquisition context with distributed OSM data. The reproducible source for the region is the bounded query, allow-listed conversion and bundled extract. The Overpass instance can be switched using the documented choices shown by `--help`. Runtime avoids external basemap requests and works with the prepared app shell.

The geographic route uses mapped road node IDs, applicable selected access and one-way tags and rounded segment lengths. Its endpoints snap within 750 m, with actual offsets displayed. The model omits trips beyond the extract, turn restrictions, omitted road classes, time and safety estimates. It keeps map geography separate from the authoritative health directory and the analytical fixtures.

Geographic files can be exported and restored if they match the current app's exact version and pinned hash. The staged local copy is activated in a transaction. A rejected file or interrupted transaction preserves that copy. Without the extra copy, the app uses the integrity-checked bundled map. Map version updates ship with the app. Synthetic publisher packages have their own version update, rollback and validation flow.

General safety and communication sources [WHO snakebite guidance](https://www.who.int/teams/control-of-neglected-tropical-diseases/snakebite-envenoming/treatment), [Ministry of Home Affairs ERSS 112](https://www.mha.gov.in/emergency-response-support-system-erss). Clinical distribution remains locked.
