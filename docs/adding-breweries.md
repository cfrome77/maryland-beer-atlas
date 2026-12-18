# Adding and Refreshing Brewery Directory Data

This runbook explains how to add a brewery, correct a record, and refresh the statewide directory before publishing.

## Where the data lives

| File | Purpose | Edit by hand? |
|---|---|---|
| [`data/brewery-directory.source.json`](../data/brewery-directory.source.json) | Compact source records for the statewide directory. One object per brewery. | Yes |
| [`lib/data/breweries/directory.ts`](../lib/data/breweries/directory.ts) | Generated `Brewery[]` consumed by the mock repositories and the Sanity seed. | No. Regenerate it. |
| [`lib/data/mock-data.ts`](../lib/data/mock-data.ts) | Twelve flagship records with editorial detail (hours, amenities, beer styles, images) plus trails and guides. | Yes, for editorial work |
| [`lib/validations/schemas.ts`](../lib/validations/schemas.ts) | Zod schema that every record must pass at read time. | Only when the data model changes |

The app combines both sources:

```ts
export const canonicalBreweries: Brewery[] = [...curatedBreweries, ...directoryBreweries];
```

## Source hierarchy

Use the strongest source available, and record which one you used.

1. **Maryland Brewers Association member directory** — <https://marylandbeer.org/members/>. Best signal that a brewery is currently operating and licensed in Maryland. Member pages list the county.
2. **Official brewery website** — best source for address, phone, hours, and current status. Check the visit or hours page, not just the home page.
3. **Open Brewery DB** — <https://www.openbrewerydb.org/>. Good for addresses, phone numbers, coordinates, and brewery type. Treat `closed` and `planning` entries as exclusions unless you confirm otherwise.
4. **OpenStreetMap / Overpass** — good for coordinates and `opening_hours`, weaker for status. An OSM record alone is not proof that a brewery is open.
5. **Brewers Association brewery directory** — <https://www.brewersassociation.org/directories/breweries/>. Use it to find candidates, not to confirm status. The raw Maryland export contains planning breweries, non-beer producers, chain locations, duplicate rows, and stale entries. Verify each candidate against its official site before adding it.
6. **Google Business Profile, Chamber of Commerce, local news** — use to resolve conflicts. Do not copy hours from aggregators without checking the brewery's own site.

Do not add cideries, meaderies, wineries, distilleries, homebrew shops, contract-only brands without a taproom, or breweries that are permanently closed. Seasonal taprooms are welcome; note the season in `statusNotes`.

## Add a brewery

1. Add one object to `data/brewery-directory.source.json`:

   ```json
   {
     "id": "example-brewing",
     "slug": "example-brewing",
     "name": "Example Brewing",
     "type": "Microbrewery",
     "address": "123 Main St",
     "city": "Annapolis",
     "county": "Anne Arundel",
     "zipCode": "21401",
     "phone": "410-555-0100",
     "website": "https://examplebrewing.com",
     "lat": 38.9784,
     "lng": -76.4922,
     "member": false,
     "hours": [],
     "verifiedAt": "2026-12-17",
     "verificationStatus": "Verified",
     "verificationNotes": "Official website lists the current taproom address and hours as of 2026-12-17.",
     "verificationSource": "Official brewery website",
     "verificationSourceType": "Official Website",
     "verificationSourceUrl": "https://examplebrewing.com",
     "verificationConfidence": "Medium"
   }
   ```

2. Set `verifiedAt` to the date you actually checked the record. The generator copies it into `lastVerified` and each `verification.*.checkedAt` field. If you omit it, the generator uses today's date, which is only correct for a brand-new record you just verified.
3. Keep `id` and `slug` unique and lowercase. Use the brewery name without a trailing `brewery` or `brewing` when the result stays readable (`flying-dog`, not `flying-dog-brewery-inc`).
4. Set `member` to `true` only when the brewery appears in the current Maryland Brewers Association member directory. This confirms the brewery identity and controls the default verification badge and source note. It does not verify taproom hours; hours are verified only when the record includes structured hours and a matching hours check date.
5. Record how you confirmed the record:
   - `verificationStatus`: `Verified`, `Needs Review`, or `Community Submitted`. Defaults to `Verified` for members and `Needs Review` for imported records.
   - `verificationNotes`: the specific evidence or the reason the record still needs review. Required for every imported record, and for every record left at `Needs Review`.
   - `verificationSource`, `verificationSourceType`, `verificationSourceUrl`, and `verificationConfidence`: optional source metadata copied into the detail page verification panel.
6. Add hours only when you have a source. Use 24-hour `HH:MM` values:

   ```json
   "hours": [
     { "day": "Thursday", "isClosed": false, "periods": [{ "opens": "16:00", "closes": "21:00" }] },
     { "day": "Friday", "isClosed": false, "periods": [{ "opens": "12:00", "closes": "22:00" }] },
     { "day": "Monday", "isClosed": true, "periods": [] }
   ]
   ```

   Omit `hours` entirely when the schedule is unknown. An empty array is better than guessed hours.

7. Regenerate the TypeScript file:

   ```bash
   npm run data:breweries
   ```

   The generator validates required fields, ZIP format, coordinates, brewery type, county-to-region mapping, duplicate IDs and slugs, closed records without `statusNotes`, and imported or `Needs Review` records without `verificationNotes`. It exits non-zero on any error.

8. Validate the whole dataset through the same Zod schema the app uses:

   ```bash
   npx tsx -e "import { canonicalBreweries } from './lib/data/mock-data'; import { normalizeAndValidateBreweryList } from './lib/validations/schemas'; console.log(normalizeAndValidateBreweryList(canonicalBreweries).length)"
   ```

9. Run the checks:

   ```bash
   npm run lint
   npm test
   npm run build
   ```

## Editorial descriptions and images

Priority records (the first directory page, the home page, and the first brewery on each county page) should carry original editorial copy. A licensed image is optional until a real brewery photo is available; records without one keep the placeholder.

- Until a real brewery photo is available, omit `image` and the record falls back to `/images/brewery-placeholder.svg`. Do not substitute an unrelated stock photo.
- When you have a licensed image, store it under `public/images/breweries/<slug>.jpg` and reference it as `/images/breweries/<slug>.jpg`.
- Use a CC0, CC BY, or CC BY-SA image, or a brewery-supplied photo with permission. Do not copy an image without a compatible license.
- Record `imageCredit`, `imageLicense`, `imageLicenseUrl`, and `imageSourceUrl` for every image, and create or update `public/images/breweries/ATTRIBUTION.md`.
- Write two to three sentences (140–700 characters) of original copy: what the brewery is known for, the taproom experience, and one practical tip. Do not repeat another record's description.
- Set `imageIsRepresentative` to `true` when the photo is licensed stock photography rather than a photo of that brewery. The detail page labels representative images.

When a licensed image is available, add it with complete attribution:

```json
{
  "description": "Example Brewing is a microbrewery on Main Street in Annapolis, a short walk from the city dock. Its taproom pours small-batch beer in a converted storefront with room for groups. Tip: confirm current hours on the brewery website before visiting.",
  "image": "/images/breweries/example-brewing.jpg",
  "imageAlt": "Brewery taproom with wooden tables and a bar",
  "imageCredit": "Example Photographer",
  "imageLicense": "CC BY 4.0",
  "imageLicenseUrl": "https://creativecommons.org/licenses/by/4.0/",
  "imageSourceUrl": "https://commons.wikimedia.org/wiki/File:Example_brewery.jpg",
  "imageIsRepresentative": true
}
```

A description may exist without an image while a photo is pending. When an image is added it must include a description and complete attribution; the generator rejects images without a description, incomplete attribution, short or single-sentence copy, and duplicate descriptions or images.

## Field reference

| Field | Rules |
|---|---|
| `type` | `Microbrewery`, `Brewpub`, `Production`, or `Farm Brewery` |
| `county` | One of Maryland's 23 counties or `Baltimore City`. Write `Baltimore County`, not `Baltimore`. |
| `region` | Derived by the generator: Western (Garrett, Allegany, Washington), Central (Frederick, Carroll, Howard, Baltimore County, Baltimore City, Harford), Capital (Montgomery, Prince George's), Southern (Anne Arundel, Calvert, Charles, St. Mary's), Eastern Shore (Cecil, Kent, Queen Anne's, Caroline, Talbot, Dorchester, Wicomico, Worcester, Somerset) |
| `zipCode` | Five digits or ZIP+4 |
| `phone` | `410-555-0100` format, or an empty string |
| `website` | Full URL, or an empty string |
| `lat` / `lng` | Decimal degrees. Prefer the brewery's own address over a county centroid. |
| `member` | `true` only for current Maryland Brewers Association members |
| `amenities` | Optional array of values from `BREWERY_AMENITIES` in [`lib/constants/amenities.ts`](../lib/constants/amenities.ts). Omit when unknown. |
| `beerStyles` | Optional array of values from `BEER_STYLES` in [`lib/constants/beer-styles.ts`](../lib/constants/beer-styles.ts). Omit when unknown. |
| `status` | Optional operating status. Use `Permanently closed` for confirmed closures and `Seasonal` for seasonal taprooms. Defaults to `Open`. |
| `statusUpdatedAt` | Date the status last changed or was confirmed. Defaults to `verifiedAt`. |
| `statusNotes` | Required for `Permanently closed` and `Closed` records. Shown in the operating notice. |
| `description` | Optional editorial copy, 140–700 characters and at least two sentences. Required when `image` is set, and must be unique. |
| `image` | Optional. Omit to use the placeholder while a real photo is pending. When set, use a local path such as `/images/breweries/example-brewing.jpg` or a licensed remote URL. |
| `imageAlt` | Descriptive alt text, at least 10 characters. Required when `image` is set. |
| `imageCredit` | Photographer or image source. Required when `image` is set. |
| `imageLicense` | One of `CC0`, `CC BY 2.0`, `CC BY 3.0`, `CC BY 4.0`, `CC BY-SA 2.0`, `CC BY-SA 3.0`, `CC BY-SA 4.0`, or `Public domain`. |
| `imageLicenseUrl` | Link to the license deed. Required when `image` is set. |
| `imageSourceUrl` | Link to the source file page. Required when `image` is set. |
| `imageIsRepresentative` | `true` when the image is licensed stock photography rather than a photo of that brewery. |
| `verificationStatus` | `Verified`, `Needs Review`, or `Community Submitted`. Defaults to `Verified` for members and `Needs Review` for imported records. |
| `verificationNotes` | The evidence used or the reason a record remains `Needs Review`. Required for every imported record and every `Needs Review` record. |
| `verificationSource` | Human-readable source name, such as `Official brewery website`. |
| `verificationSourceType` | `Official Website`, `Social Media`, `Direct Communication`, `Community Report`, or `Other`. |
| `verificationSourceUrl` | Link to the source used for the check. |
| `verificationConfidence` | `Low`, `Medium`, or `High`. Defaults to `High` for members and `Medium` for imported records. |

## Verification rules

- A record marked `Verified` means identity, address, and contact details were checked against a current source. It does not mean hours are confirmed.
- Hours imported from OpenStreetMap carry a source URL but are not marked verified. The badge stays `Identity Verified` until hours are checked against an official source, so re-check them before publishing.
- Every imported record must carry `verificationNotes` describing the check or the reason it still needs review. The generator fails when an imported record is marked `Verified` or `Needs Review` without notes.
- Records imported from Open Brewery DB or OpenStreetMap alone stay at `Needs Review` and show an amber badge. Do not mark them `Verified` without checking an official or recent social source.
- Set dates to the day the source was actually checked. Do not advance a date to make a badge green.
- When a brewery closes, set `status` to `Permanently closed`, update `statusUpdatedAt`, and add a short `statusNotes` line. Do not delete the record; detail pages and trails may still reference it.

## Refresh cadence

Follow [`docs/data-operations.md`](./data-operations.md): status every 30 days, hours every 90 days, amenities every 180 days, and the general record every 90 days.

## Before publishing

1. Work through the records with `verificationStatus: 'Needs Review'`. Confirm the brewery is operating and that the address is current, or record why the record cannot be verified yet.
2. Fill in hours for the highest-traffic breweries first. Roughly half the directory still has no hours.
3. Add amenities and beer styles for records that will be featured on the home page or in trails.
4. Run `npm run verify:freshness`, `npm run audit:data -- --strict`, `npm run lint`, `npm test`, and `npm run build`.
5. Publish the canonical facts and editorial layer in this order:
   1. Edit `data/brewery-directory.source.json`.
   2. Run `npm run data:breweries` to regenerate `lib/data/breweries/directory.ts`.
   3. Run `npm run seed:sanity:prod` to create missing Sanity documents and refresh canonical fields on existing ones.
   4. Run `npm run verify:sanity:prod` and confirm every canonical brewery and expected county is present exactly once.
   5. Deploy with `USE_MOCK_DATA=false` so the app reads Sanity and merges the canonical facts at read time.

   The generated directory is not uploaded to Sanity automatically. The seed creates missing editorial documents and refreshes canonical fields, but it never replaces a document or edits editorial content. `USE_MOCK_DATA=true` bypasses Sanity entirely, so it cannot validate the production read path.
6. Post-deploy smoke check with `USE_MOCK_DATA=false`:
   - `/breweries` returns the full directory count, not an empty list.
   - A known detail page, such as `/breweries/flying-dog-brewery`, shows the canonical address, city, county, and verification fields.
   - A county page, such as `/breweries/county/frederick`, lists its breweries.
7. Confirm that no county page is empty and that the map does not cluster unrelated breweries at one pin.

## Current coverage and known gaps

- The directory covers 22 of Maryland's 24 county-level jurisdictions. Charles and Somerset have no operating brewery in the current sources. Both gaps are recorded in [`lib/constants/county-coverage.ts`](../lib/constants/county-coverage.ts) and summarized on the About page, so the missing county pages read as checked findings.
- 103 of 125 records have hours: 71 from official brewery websites, 20 from OpenStreetMap, and 12 curated. The remaining 22 records still need hours.
- Amenities and beer styles are populated for 34 imported records; the remaining imported records still need them.
- Records that share a building, such as Key Brewing and Monument City at 1 N Haven St, intentionally share coordinates.

When a brewery opens in a gap county, add the record and delete the county from `COUNTY_COVERAGE_GAPS`. When a county loses its last operating brewery, add a gap entry with the reason, check date, and sources. `tests/county-coverage.test.ts` fails when a jurisdiction is neither represented in the directory nor documented as a gap.
