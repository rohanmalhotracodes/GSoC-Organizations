<p align="center">
  <img src="./public/brand/gsoc-organizations-logo-256.png" width="112" alt="GSoC Organizations logo">
</p>

# GSoC Organizations

**The organization directory is temporarily unavailable.** Imported archive
data and curation rules have been withdrawn. No replacement dataset is
published in this version.

## Acknowledgment and withdrawal

Earlier versions reused the 2016–2026 archive snapshots, organization-rename
mappings, and technology/topic normalization rules from
[Nishant Mittal’s gsoc-organizations repository](https://github.com/nishantwrp/gsoc-organizations),
the project behind [gsocorganizations.dev](https://gsocorganizations.dev/).
It was also a reference for the directory’s layout and behavior. The earlier
research-note references did not clearly disclose the extent of reuse. We
apologize for that incomplete acknowledgment and the incorrect changes to two
historical contributor records.

See [the withdrawal record](./docs/data-withdrawal.md) and
[historical research notes](./docs/product-research.md). The acknowledgment
remains even though the imported material is removed from the current version.
Git history has not been rewritten.

## Current code

The remaining Astro/React application components, project branding, and
contributor automation remain. Manually curated repository destinations are
preserved in `data/curated-repositories.json`. They do not constitute a
replacement organization dataset.

The new independent importer retrieves records directly from Google's public
archive endpoints. It produces a local candidate and a coverage report, without
changing the runtime dataset or enabling the directory. See
[the importer guide](./docs/official-data-import.md) and
[the latest quality report](./data/official/quality-report.md).

```sh
npm run import:official
npm run verify:official
```

The directory remains disabled pending review of source gaps, organization
identity/rename candidates, fresh image caching, and runtime integration.

## Run locally

Requires Node.js 20.11 or newer.

```sh
npm ci
npm run dev
```

The local site displays the withdrawal notice. Cloudflare middleware supplies
the production HTTP 503 response for directory routes.

```sh
npm run format:check
npm run validate
npm test
npm run build
npm run test:e2e
```

Dataset-dependent directory browser tests are suspended while no archive is
published; withdrawal-page and middleware tests cover the current behavior.

## Contributing and deployment

Read [CONTRIBUTING.md](./CONTRIBUTING.md) and [CLA.md](./CLA.md). Existing issue
claiming, PR checks, and maintainer review automation remain in place.

Production deployment is controlled by the existing weekly/manual workflow;
changing local files or opening a PR does not publish the removal.

## License

Original source code is licensed under [AGPL-3.0-only](./LICENSE). Third-party
materials retain their own rights and terms. See [BRAND_AND_DATA.md](./BRAND_AND_DATA.md).
