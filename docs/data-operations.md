# Data Operations: Verification Cadence & Refresh Runbook

This document defines who keeps brewery operating facts current, how often each field is re-checked, and the steps to refresh data before and after launch.

## Ownership

| Role | Owner | Responsibility |
|---|---|---|
| Primary | Data Operations Lead (repository maintainer, @cfrome77) | Owns the cadence, schedules reviews, and approves date refreshes before a release. |
| Backup | On-call repository maintainer | Covers reviews when the primary owner is unavailable and handles urgent closure reports. |
| Editorial | Sanity Studio editor | Maintains descriptions, highlights, images, recommendations, and other editorial copy. |

Urgent corrections (a closure, a wrong address, or unsafe hours) bypass the cadence. Update the record immediately and note the source.

## Re-verification cadence

The cadence is implemented in [`lib/constants/data-verification.ts`](../lib/constants/data-verification.ts) so tooling and documentation stay aligned.

| Field | Cadence | Owner | Primary sources | Notes |
|---|---|---|---|---|
| Operating status | Every 30 days | Data Operations Lead | Official website, social media, direct contact | Escalate closures immediately; do not wait for the monthly review. |
| Operating hours | Every 90 days | Data Operations Lead | Official website, Google Business Profile, direct contact | Re-check before holidays, daylight-saving changes, and seasonal patio hours. |
| Amenities | Every 180 days | Data Operations Lead | Official website, recent visitor reports | Confirm food trucks, dog friendliness, outdoor seating, tours, and accessibility features. |
| General record (`lastVerified`) | Every 90 days | Data Operations Lead | The field sources above | Aligns with the public fresh-data threshold. |

Public freshness badges use these thresholds:

- **Fresh**: verified within 90 days.
- **Stale**: verified 91–180 days ago.
- **Outdated**: verified more than 180 days ago, or flagged `Needs Review`.

## Where verification dates live

Canonical brewery facts live in [`lib/data/mock-data.ts`](../lib/data/mock-data.ts) until they move to a dedicated datastore. The statewide directory is generated from [`data/brewery-directory.source.json`](../data/brewery-directory.source.json) into [`lib/data/breweries/directory.ts`](../lib/data/breweries/directory.ts). See [`docs/adding-breweries.md`](./adding-breweries.md) for the add/refresh workflow. Each record has:

- `lastVerified`: the date the overall record was checked.
- `verification.general.checkedAt`, `verification.hours.checkedAt`, `verification.amenities.checkedAt`: per-field check dates.

Sanity stores editorial content only. The seed script does **not** copy canonical verification fields into Sanity. Update verification dates in the canonical dataset, then let the read-time merge in `mergeSanityEditorialWithCanonical` supply them to the app.

`ContentService` passes the `canonicalBreweries` dataset into every Sanity repository. Sanity documents supply editorial fields such as descriptions, images, highlights, atmosphere, recommendations, hours, social links, and amenities; canonical records supply the required domain facts. A Sanity document with no matching canonical record is skipped with a warning instead of being rendered as an invalid brewery.

Set dates to the day the source was actually checked. Do not advance a date just to make a badge green.

## Publishing canonical changes

`USE_MOCK_DATA=true` serves the bundled JSON/TS directory directly and never queries Sanity. `USE_MOCK_DATA=false` serves Sanity and merges the canonical directory into each read, so both the seed and the canonical dataset must be current.

Publish a canonical change in this order:

1. Edit `data/brewery-directory.source.json`.
2. Run `npm run data:breweries` to regenerate `lib/data/breweries/directory.ts`.
3. Run `npm run seed:sanity:prod` to create missing Sanity documents.
4. Deploy with `USE_MOCK_DATA=false`.

After deployment, verify the production read path with `USE_MOCK_DATA=false`:

- `/breweries` returns the full directory count, not an empty list.
- A known brewery page, such as `/breweries/flying-dog-brewery`, shows the canonical address, city, county, and verification fields.
- A county page, such as `/breweries/county/frederick`, lists its breweries.

A smoke test that only runs with `USE_MOCK_DATA=true` proves the bundled data works, but it does not prove the Sanity read path works.

## Brewery data audit modes

`npm run audit:breweries` (alias `npm run audit:data`) runs the schema, duplicate, coordinate, hours, contact, freshness, and reference checks defined in [`lib/validations/quality.ts`](../lib/validations/quality.ts).

| Mode | Command | Data source | Credentials | Exit code |
|---|---|---|---|---|
| Production | `npm run audit:breweries -- --strict` | Sanity CMS | `NEXT_PUBLIC_SANITY_PROJECT_ID` (and optionally `SANITY_API_TOKEN`) | Non-zero on critical errors |
| Mock | `npm run audit:breweries -- --mock` | Bundled `canonicalBreweries` (125 records) | None | Non-zero only with `--strict` and critical errors |
| Deliberate skip | `npm run audit:breweries -- --allow-unconfigured` | None | None | `0`, but no audit ran |

**Production mode fails closed.** If `NEXT_PUBLIC_SANITY_PROJECT_ID` is missing or set to a placeholder, the script prints `SANITY_NOT_CONFIGURED` and exits `1`. It also exits `1` when the Sanity request fails or returns no brewery records. CI and release scripts must treat any non-zero exit as a failed gate. Do not add `--allow-unconfigured` to automation; it exists only for local exploratory runs where skipping the audit is intentional.

**Mock mode** audits the canonical bundled dataset in [`lib/data/mock-data.ts`](../lib/data/mock-data.ts), including the 125 brewery records generated from [`data/brewery-directory.source.json`](../data/brewery-directory.source.json). Use it to reproduce the production checks locally without Sanity credentials:

```bash
npm run audit:breweries -- --mock
npm run audit:breweries -- --mock --strict
npm run audit:breweries -- --mock --json
```

Add `--json` to either mode for machine-readable output. `--strict` turns critical schema errors, duplicates, and broken references into a non-zero exit code. Mock findings usually point at the bundled dataset or the generated directory, not at Sanity.

## Seed safety

`npm run seed:sanity:prod` and `npm run seed:sanity:dev` are safe to re-run:

- The seed stages every document with `createIfNotExists`, never `createOrReplace`.
- Existing documents are left untouched, including editorial fields such as descriptions, highlights, atmosphere, images, recommendations, and curated notes.
- Missing documents are created with baseline content. The seed never deletes documents.
- A second run is a no-op for documents that already exist.

Because the seed will not overwrite existing records, edit existing brewery, trail, guide, county, or category documents in Sanity Studio. Use the seed only to create missing baseline documents.

## Before launch

1. Re-check every canonical record against its official source. Update `lastVerified` and each `verification.*.checkedAt` value in `lib/data/mock-data.ts` to the actual verification date.
2. Run the freshness gate:
   ```bash
   npm run verify:freshness
   ```
3. Run the production data audit. It exits non-zero when Sanity is unconfigured, unreachable, empty, or has critical data errors:
   ```bash
   npm run audit:data -- --strict
   ```
   For a credential-free dry run of the same checks, use `npm run audit:data -- --mock --strict`.
4. Export a backup before writing to Sanity:
   ```bash
   npm run sanity:export production-backup.tar.gz
   ```
5. Seed the production dataset:
   ```bash
   npm run seed:sanity:prod
   ```
6. Spot-check `/breweries` and a few detail pages. Confirm badges show `Recently Verified`, not `Stale Data` or `Outdated Verification`.
7. Record the review date and reviewer in the launch checklist or release notes.

## After launch

| Frequency | Action | Owner |
|---|---|---|
| Weekly | Review edit reports and closure notices. Update urgent status changes immediately. | On-call maintainer |
| Monthly | Re-check operating status for every brewery. Update `status`, `statusUpdatedAt` when the status changes, and `verification.general.checkedAt`. | Data Operations Lead |
| Quarterly | Re-check hours and amenities. Update `lastVerified` and the matching `verification.*.checkedAt` values. Run `npm run verify:freshness` and `npm run audit:data -- --strict`. | Data Operations Lead |
| Before holidays and daylight-saving changes | Re-check hours and special closures. | Data Operations Lead |
| When a brewery opens, closes, or moves | Add or update the canonical record, then run the seed to create any missing Sanity documents. | Data Operations Lead |

For existing records, update canonical facts and verification dates in `lib/data/mock-data.ts`, and update editorial copy in Sanity Studio. Re-running the seed after a canonical change creates only new documents; it does not push changed facts into existing Sanity documents.

## Recovery

- **Bad seed or content edit**: restore from the most recent export:
  ```bash
  npm run sanity:import production-backup.tar.gz production
  ```
- **Dataset rebuild**: export first, then delete documents intentionally in Sanity and re-run the seed. The seed is additive, so deleting is a separate, deliberate action.
- **Freshness gate fails**: open the report from `npm run verify:freshness`, re-check the listed breweries, update their dates, and run the gate again. Do not bypass the gate for a launch.
