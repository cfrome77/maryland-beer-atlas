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

Badge copy also names which fields were checked. A record imported from the Maryland Brewers Association directory confirms the brewery identity, not its hours:

- **Hours & Identity Verified**: the identity and the hours field both have a check inside the fresh window.
- **Identity Verified**: the identity was checked, but hours were never checked or their check is stale. Confirm hours with the brewery before visiting.
- **Stale Data** / **Outdated Verification**: the identity check is older than the thresholds above. The summary states whether hours were ever checked.

The detail page field-level panel lists identity, address, hours, and amenities separately, with `Verified <date>` or `Not verified` for each. Do not describe a record as hours-verified unless `verification.hours.verified` is `true` and `verification.hours.checkedAt` is current.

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
3. Export a backup with `npm run sanity:export production-backup.tar.gz`.
4. Run `npm run seed:sanity:prod` to create missing Sanity documents and refresh canonical fields on existing ones.
5. Run `npm run verify:sanity:prod` and confirm every canonical brewery and expected county is present exactly once.
6. Deploy with `USE_MOCK_DATA=false`.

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

## Production Sanity seed verification

`npm run verify:sanity:prod` compares the production dataset with the canonical directory. It queries every `brewery` and `county` document and fails when:

- a canonical brewery has no Sanity document;
- a brewery appears in more than one Sanity document;
- an expected county document is missing;
- a county appears in more than one Sanity document, even under a different `_id`;
- a brewery has no county reference, or references a county document that does not exist;
- a brewery slug does not match the canonical directory, which would make its detail page return 404.

Unexpected brewery or county documents are reported as warnings because the read path skips unmatched brewery documents. The command exits `1` when Sanity is unconfigured, the query fails, or any check fails. Add `--json` for machine-readable output. `--allow-unconfigured` exists only for deliberate local skips; do not use it in release automation.

```bash
npm run verify:sanity:prod
npm run verify:sanity:prod -- --json
```

## Seed safety

`npm run seed:sanity:prod` and `npm run seed:sanity:dev` are safe to re-run:

- Every document is staged with `createIfNotExists`, never `createOrReplace`, so a missing document is created and an existing document is not replaced.
- Canonical fields on existing brewery, county, and category documents are refreshed with a follow-up `patch`: brewery name, slug, brewery ID, postal code, latitude, longitude, and county reference; county name, slug, and region; category name, slug, and type.
- Editorial fields are preserved, including descriptions, highlights, atmosphere, images, recommendations, curated notes, hours, amenities, and social links.
- Trail and guide documents are never patched.
- The seed never deletes documents, and a second run produces the same mutations.

Edit editorial content in Sanity Studio. The seed refreshes canonical facts but does not manage editorial copy.

## Before launch

The repository-vs-production split, including the current known audit findings, is summarized in [`docs/launch-readiness.md`](./launch-readiness.md).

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
4. Fill missing social links from official brewery websites:
   ```bash
   npm run data:social -- --verbose
   npm run data:social -- --write
   npm run data:breweries
   ```
   Review the verbose output before writing. The extractor only accepts links whose
   handle matches the brewery name or website domain, and it skips share buttons
   and post URLs.
5. Export a backup before writing to Sanity:
   ```bash
   npm run sanity:export production-backup.tar.gz
   ```
6. Seed the production dataset:
   ```bash
   npm run seed:sanity:prod
   ```
7. Verify the seeded dataset:
   ```bash
   npm run verify:sanity:prod
   ```
   The command must report every canonical brewery and expected county exactly once before you publish.
8. Spot-check `/breweries`, `/breweries/county/baltimore-city`, and a few detail pages. Confirm badges show `Hours & Identity Verified` or `Identity Verified`, not `Stale Data` or `Outdated Verification`, and that no page returns a placeholder or 404.
9. Record the review date and reviewer in the launch checklist or release notes.

## After launch

| Frequency | Action | Owner |
|---|---|---|
| Weekly | Review edit reports and closure notices. Update urgent status changes immediately. | On-call maintainer |
| Monthly | Re-check operating status for every brewery. Update `status`, `statusUpdatedAt` when the status changes, and `verification.general.checkedAt`. | Data Operations Lead |
| Quarterly | Re-check hours and amenities. Update `lastVerified` and the matching `verification.*.checkedAt` values. Run `npm run verify:freshness` and `npm run audit:data -- --strict`. | Data Operations Lead |
| Before holidays and daylight-saving changes | Re-check hours and special closures. | Data Operations Lead |
| When a brewery opens, closes, or moves | Add or update the canonical record, run the seed, then run `npm run verify:sanity:prod`. | Data Operations Lead |

For existing records, update canonical facts and verification dates in `lib/data/mock-data.ts`, and update editorial copy in Sanity Studio. Re-running the seed after a canonical change creates missing documents and refreshes canonical fields on existing documents; editorial fields stay untouched.

## Recovery

- **Bad seed or content edit**: restore from the most recent export:
  ```bash
  npm run sanity:import production-backup.tar.gz production
  ```
- **Dataset rebuild**: export first, then delete documents intentionally in Sanity and re-run the seed. The seed creates missing documents and patches canonical fields, but it never deletes, so deleting is a separate, deliberate action.
- **Freshness gate fails**: open the report from `npm run verify:freshness`, re-check the listed breweries, update their dates, and run the gate again. Do not bypass the gate for a launch.
