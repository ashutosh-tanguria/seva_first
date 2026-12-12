# Decisions and deviations
Document changes from source or pack, rationale, safety impact, tests and approval dependency. Do not silently alter fixture outcomes or invent validation.

- The attached session brief limits implementation to P00–P01 and a focused P02 slice. Offline installation, public-facing community materials and the full registry release workflow remain later gates.
- The authorized GitHub repository is public and was empty at inspection. Preserve `reference/` locally with its original hashes. Keep its supplementary PDFs, presentation renders and third-party news crops outside Git. The app uses only invented fixture data and local project assets.
- Use the supplied schematic coordinate system and dated synthetic planning policy. The older prototype's symptom-directed referral text is superseded by docs/07.

## Production shell and version boundaries

The loopback Node server serves the unchanged manifest and fixture bytes and accepts read-only API requests. The app compiles the supplied JSON Schemas before bundling so browser validation works with a Content Security Policy that disallows runtime code evaluation. Health, manifests and bundles fetched for validation bypass service-worker caching. The package profile supports one self-contained snapshot entry per manifest. IndexedDB activates validated data atomically, retains a previous copy and rejects unknown schemas, mismatched digests and silent downgrades. Shell and data readiness are tracked independently.
