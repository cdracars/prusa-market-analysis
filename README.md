# Prusa Index

A local-friendly market workspace for saved Prusa printer, complete-kit, bundle
and parts observations. Built with Next.js 15, React 19 and TypeScript. The UI
is statically exported for GitHub Pages; it does not scrape eBay or need keys.

## Develop and verify

Use Node.js 24 and the pinned Yarn 4.6 release:

```powershell
corepack yarn install --immutable
corepack yarn dev
corepack yarn typecheck
corepack yarn lint
corepack yarn test:unit
corepack yarn playwright install chromium
corepack yarn test:e2e
```

`test:e2e` builds first, then exercises the actual static export using a temporary
loopback-only Python HTTP server. Python 3 must be available. Tests cover desktop
and mobile layouts, search/filtering, pagination, details and keyboard focus,
CSV export, local import, and failed-refresh recovery. Fixtures are synthetic;
they are intercepted by tests and never copied to public market data. Screenshots
and traces are under `test-results/`, ignored by Git.

## Bring in a collection

The page reads `public/data/current/listings.json`. It also has **Open snapshot**,
which parses a selected JSON file locally in memory without uploading it.
**Reload feed** rereads the published file; it does not collect new eBay results.

With `ebay_prusa_scrapper` cloned alongside this repository, load its prepared
Wield extension in your own browser, then run `scripts/refresh-market.cmd`.
It performs one bounded local collection and writes this webview's feed. Start
`yarn dev` and select **Reload feed** after collection completes.

The equivalent command from the scraper repository is:

```powershell
uv run --locked prusa-market collect --web-data "C:\Users\cdrac\code\prusa-market-analysis\public\data"
```

A completed collection can be exported again without new reads:

```powershell
uv run --locked prusa-market export-web "C:\path\to\capture\receipt.json" --web-data "C:\Users\cdrac\code\prusa-market-analysis\public\data"
```

The collector writes `current/listings.json`, `historical/YYYY/MM/listings_*.json`
and `metadata.json`. The old `timestamp`, `total_listings`, `listings` envelope and
numeric `price`/`shipping_cost`/`total_cost` fields remain compatible. Schema 2
adds `listing_kind`, `currency`, `condition`, `price_kind`, `observed_at`,
`time_basis` and bounded-search `coverage`. Unknown shipping and missing seller,
MSRP or auction-end information remain null. Private capture paths stay local.

## Reading the market

- Printer, kit, bundle and accessory groups stay distinct. Categories and kit
  completeness are inferred, not verified.
- Asking prices, current bids and mixed formats are filtered separately.
- Comparable groups separate model, listing kind, condition, currency and format.
  The price landscape shows a recency-weighted median and full observed range,
  not a valuation. Weight halves every seven days, with a 0.1% floor; undated,
  uncertain and future observations carry only 0.1%. Groups rank by summed weight
  rather than raw count. Groups without reliable observations in the last 28 days
  are marked old or uncertain. Counts and ranges retain history. Age refers to
  the observation, not the printer generation. Old-only groups are not current
  price estimates.
- Old or undated captures are visibly marked. Legacy timestamps without timezones
  remain uncertain. Availability, seller quality and completed sale prices are
  not inferred from a saved result.
- Invalid rows and duplicate conflicts are reported. A failed reload or import
  retains the last successfully loaded snapshot. CSV export uses the filtered view.

## Publishing

`NEXT_PUBLIC_BASE_PATH=/prusa-market-analysis yarn build` produces a GitHub Pages
build under `out/`. Assets and feed requests share that base path. The existing
Update Data workflow copies feeds from `ebay_prusa_scrapper`'s default branch
and deploys; local collection does not commit, push or dispatch that workflow.
To use that route, publish a reviewed compatible feed in that data repository
first. A local file import changes only the current browser view.

Fresh local Wield acquisition
still requires the user's browser extension approval. A saved hosted probe was
replayed through the Python exporter and this TypeScript reader: 26 retained
items, zero reader rejections, two printer bundles and 24 parts/upgrades. This is
contract evidence, not a fresh local run or a Prusa-wide market estimate.

The checked-in current feed was recovered from that saved probe: 26 observations
(two printer bundles and 24 parts/upgrades), with three capture exclusions.
It retains its original observation time and is labeled `Saved capture replay`.
It is not a new all-Prusa collection. No synthetic verification fixtures were
published as listing data.

Before copying or committing incoming data, Update Data now runs
`scripts/validate-feed.ts`. It rejects invalid rows and unverified empty feeds,
preserving the last good webview snapshot. A dated schema-2 local collection
with explicit zero totals on all captured pages may still publish an empty
sample. This prevents the data repository's old empty legacy snapshot from
silently erasing the recovery; fresh compatible data must be published there
before the cross-repository update workflow can resume successfully.

## Workshop interface and taxonomy

The workshop interface adds a family browser, larger listing cards and an
optional inventory table. Families lead into model filters; listing kinds stay
separate from seller-recorded condition. Parts have component-purpose filters,
and their price groups separate component purposes as well as model, condition,
currency and price format. The filtered CSV includes family and component group.

Family assignments follow a recorded model when available, with title-based
fallback for unknown models. Cross-family and unknown cases remain visible.
These are browsing inferences, not verified compatibility or kit completeness.
The in-app field guide and GLOSSARY.md define the terms. Printer line art is
explicitly labeled as a family illustration, not a product photograph.

## Deployment

Merging into `main` runs Publish Prusa Index, which validates and deploys this
repository's checked-in snapshot through GitHub Pages' native Actions deployment.
It does not import upstream data. Update Data remains the separate guarded
upstream-import workflow. Both publishers share a concurrency group.

Every build writes `build-info.json` with its source commit and build time so
the deployed version can be verified. This generated file is not source data.
