# Decisions and deviations
Document changes from source or pack, rationale, safety impact, tests and approval dependency. Do not silently alter fixture outcomes or invent validation.

- The attached session brief limits implementation to P00–P01 and a focused P02 slice. Offline installation, public-facing community materials and the full registry release workflow remain later gates.
- The authorized GitHub repository is public and was empty at inspection. Preserve `reference/` locally with its original hashes. Keep its supplementary PDFs, presentation renders and third-party news crops outside Git. The app uses only invented fixture data and local project assets.
- Use the supplied schematic coordinate system and dated synthetic planning policy. The older prototype's symptom-directed referral text is superseded by docs/07.

## Production shell and version boundaries

The loopback Node server serves the unchanged manifest and fixture bytes and accepts read-only API requests. The app compiles the supplied JSON Schemas before bundling so browser validation works with a Content Security Policy that disallows runtime code evaluation. Health, manifests and bundles fetched for validation bypass service-worker caching. The package profile supports one self-contained snapshot entry per manifest. IndexedDB activates validated data atomically, retains a previous copy and rejects unknown schemas, mismatched digests and silent downgrades. Shell and data readiness are tracked independently.

## Release evidence and safeguards

The community reads only the currently selected validated Atlas package. Optional location lookup was omitted because the four geographical fixtures use invented coordinates. Manual selection is always available, and geolocation is disabled by the production server’s Permissions Policy. The fixed Bengali text and printed cards are demonstration drafts that require clinician and native-speaker review for operational distribution.

The current brief extended the interrupted P00–P02 work through P06 and authorized incremental source-only pushes to the existing GitHub repository. The original distributed root README was intentionally replaced with the local-release entry point. Its unmodified source is recoverable from `b7498cc:README.md`. No manifest entries, source inputs, fixtures, expected results, or oracles were rewritten. Screenshot and PDF artifacts contain only actual synthetic application output.

## Experience upgrade

- Keep real Ghatal geography and the four controlled synthetic planning datasets independent. Mapped facility locations carry no readiness or contact data. A verified national emergency number appears only in general safety information, independent of facility records. Clinical distribution remains locked.
- Use a locally bundled Leaflet vector map and an immutable ODbL extract. Import named locations, road node topology and selected water geometry through a bounded Overpass query. Preserve source date and attribution. A geographic planning route can illustrate mapped connectivity using distance, with no healthcare destination recommendation.
