import './setup-env';
import { getSanityDataset, isSanityConfigured } from '../lib/config';
import {
  SanitySeedVerificationReport,
  verifySanitySeed,
} from '../lib/sanity/verification';

/**
 * Verifies that the production Sanity dataset matches the canonical brewery
 * directory: every canonical brewery has exactly one document, every expected
 * county document exists once, and brewery county references resolve.
 */

const isJsonMode = process.argv.includes('--json');
const allowUnconfigured = process.argv.includes('--allow-unconfigured');

function printReport(report: SanitySeedVerificationReport) {
  console.log(`Dataset: ${getSanityDataset()}`);
  console.log(`Breweries: ${report.actualBreweryCount} found, ${report.expectedBreweryCount} expected`);
  console.log(`Counties:  ${report.actualCountyCount} found, ${report.expectedCountyCount} expected`);

  if (report.missingBreweries.length > 0) {
    console.log('\nMissing breweries:');
    for (const id of report.missingBreweries) console.log(`- ${id}`);
  }

  if (report.duplicateBreweries.length > 0) {
    console.log('\nDuplicate brewery documents:');
    for (const duplicate of report.duplicateBreweries) {
      console.log(`- ${duplicate.breweryId}: ${duplicate.documentIds.join(', ')}`);
    }
  }

  if (report.missingCounties.length > 0) {
    console.log('\nMissing counties:');
    for (const county of report.missingCounties) console.log(`- ${county}`);
  }

  if (report.duplicateCounties.length > 0) {
    console.log('\nDuplicate county documents:');
    for (const duplicate of report.duplicateCounties) {
      console.log(`- ${duplicate.county}: ${duplicate.documentIds.join(', ')}`);
    }
  }

  if (report.breweriesWithoutCounty.length > 0) {
    console.log('\nBreweries without a county reference:');
    for (const id of report.breweriesWithoutCounty) console.log(`- ${id}`);
  }

  if (report.breweriesWithUnknownCounty.length > 0) {
    console.log('\nBreweries referencing a missing county document:');
    for (const issue of report.breweriesWithUnknownCounty) {
      console.log(`- ${issue.breweryId} -> ${issue.countyRef}`);
    }
  }

  if (report.breweriesWithStaleSlug.length > 0) {
    console.log('\nBreweries with a slug that does not match the canonical directory:');
    for (const issue of report.breweriesWithStaleSlug) {
      console.log(`- ${issue.breweryId}: expected "${issue.expected}", found "${issue.actual ?? ''}"`);
    }
  }

  for (const warning of report.warnings) {
    console.log(`\nWarning: ${warning}`);
  }

  if (report.ok) {
    console.log('\n✅ Production Sanity matches the canonical brewery directory.');
  } else {
    console.log('\n❌ Production Sanity does not match the canonical brewery directory.');
    for (const issue of report.issues) console.log(`- ${issue}`);
    console.log('\nRun `npm run seed:sanity:prod` after exporting a backup, then resolve any duplicate documents in Sanity Studio.');
  }
}

async function main() {
  if (!isSanityConfigured()) {
    const message =
      'Sanity is not configured (NEXT_PUBLIC_SANITY_PROJECT_ID is missing or set to a placeholder).';
    if (isJsonMode) {
      console.log(JSON.stringify({ error: 'SANITY_NOT_CONFIGURED', message }, null, 2));
    } else {
      console.error(`❌ ${message}`);
      if (allowUnconfigured) {
        console.warn('Skipping verification because --allow-unconfigured was passed. This is not a passing release gate.');
      } else {
        console.error('Set NEXT_PUBLIC_SANITY_PROJECT_ID to verify production, or pass --allow-unconfigured to skip deliberately.');
      }
    }
    process.exit(allowUnconfigured ? 0 : 1);
  }

  try {
    const report = await verifySanitySeed();

    if (isJsonMode) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      printReport(report);
    }

    process.exit(report.ok ? 0 : 1);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (isJsonMode) {
      console.log(JSON.stringify({ error: 'VERIFICATION_FAILED', message }, null, 2));
    } else {
      console.error(`❌ Failed to verify production Sanity: ${message}`);
    }
    process.exit(1);
  }
}

main();
