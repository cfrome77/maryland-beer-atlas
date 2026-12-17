import './setup-env';
import {
  AuditSource,
  BreweryAuditOptions,
  BreweryAuditOutcome,
  hasCriticalAuditFailures,
  parseAuditArgs,
  runBreweryAudit,
} from '../lib/audit/brewery-audit';
import { DatasetAuditReport } from '../lib/validations/quality';

/**
 * Maryland Beer Atlas - Brewery Data Audit Script
 *
 * Audits the canonical production dataset in Sanity CMS. Pass --mock to audit
 * the bundled 124-record dataset instead, which needs no credentials.
 */

function printHeader(mock: boolean) {
  console.log('\n================================================================');
  console.log(
    mock
      ? '        MARYLAND BEER ATLAS - MOCK DATASET AUDIT REPORT          '
      : '       MARYLAND BEER ATLAS - PRODUCTION DATA AUDIT REPORT       '
  );
  console.log('================================================================\n');
}

function printAuditError(outcome: BreweryAuditOutcome, options: BreweryAuditOptions) {
  const error = outcome.error!;

  if (options.json) {
    console.log(JSON.stringify({ error: error.code, message: error.message }, null, 2));
    return;
  }

  if (error.code === 'SANITY_NOT_CONFIGURED') {
    console.warn('⚠️  CANONICAL PRODUCTION DATA SOURCE UNCONFIGURED');
    console.warn('----------------------------------------------------------------');
    console.warn(error.message);
    console.warn('');
    if (options.allowUnconfigured) {
      console.warn('⚠️  Continuing without an audit because --allow-unconfigured was passed.');
      console.warn('   This run is a deliberate skip and must not be treated as a passing release gate.\n');
    } else {
      console.warn('❌ Audit aborted: refusing to report a passing result without data.');
      console.warn('   Pass --mock to audit the bundled dataset, or --allow-unconfigured to skip deliberately.\n');
    }
    return;
  }

  console.error('\n❌ Failed to query Sanity CMS production datasets:');
  console.error(`   ${error.message}\n`);
}

function printHumanReadableReport(report: DatasetAuditReport, source: AuditSource) {
  const target = source === 'mock' ? 'the bundled dataset' : 'Sanity CMS';

  console.log(`📅 Audit Date: ${report.targetDate}`);
  console.log(`📊 Summary Metrics Dashboard:`);
  console.log(`  ------------------------------------------------------------`);
  console.log(`  Total Records Evaluated : ${report.totalRecords}`);
  console.log(`  Valid Brewery Records   : ${report.validRecordsCount}`);
  console.log(`  Invalid Schema Records  : ${report.invalidRecordsCount}`);
  console.log(`  Attribute Duplicates    : ${report.duplicates.length}`);
  console.log(`  Close Coordinates (<50m): ${report.closeCoordinates.length}`);
  console.log(`  Invalid Coordinates     : ${report.invalidCoordinates.length}`);
  console.log(`  Hours Issues / Missing  : ${report.invalidHours.length}`);
  console.log(`  Missing Web/Contact/Img : ${report.missingContactAndMedia.length}`);
  console.log(`  Verification Issues     : ${report.verificationIssues.length}`);
  console.log(`  Closed/Inactive Status  : ${report.closedOrInactiveCount}`);
  console.log(`  Incomplete Records      : ${report.incompleteRecordsCount}`);
  console.log(`  Broken References       : ${report.brokenReferences.length}`);
  console.log(`  Avg Completeness Score  : ${report.averageCompletenessScore} / 100`);
  console.log(`  ------------------------------------------------------------\n`);

  // Section 1: Schema Validation Errors
  if (report.invalidRecords.length > 0) {
    console.log(`❌ INVALID SCHEMA RECORDS (${report.invalidRecords.length})`);
    console.log(`   Action: Fix missing required schema properties in ${target}.\n`);
    report.invalidRecords.forEach((item, i) => {
      console.log(`   ${i + 1}. [ID: ${item.id || 'N/A'}] ${item.name || 'Unnamed'}`);
      console.log(`      Error: ${item.error}`);
    });
    console.log('');
  }

  // Section 2: Duplicate Records
  if (report.duplicates.length > 0) {
    console.log(`⚠️  DUPLICATE BREWERIES DETECTED (${report.duplicates.length})`);
    console.log(`   Action: Merge or deduplicate records in ${target}.\n`);
    report.duplicates.forEach((d, i) => {
      console.log(`   ${i + 1}. "${d.breweryName}" [${d.breweryId}]`);
      console.log(`      Duplicates: "${d.duplicateOfName}" [${d.duplicateOfId}]`);
      console.log(`      Reason: ${d.matchReason} (${d.details})`);
    });
    console.log('');
  }

  // Section 3: Close Coordinates (< 50m)
  if (report.closeCoordinates.length > 0) {
    console.log(`📍 CLOSE DUPLICATE COORDINATES (<50 meters) (${report.closeCoordinates.length})`);
    console.log(`   Action: Confirm taproom locations or adjust pin coordinates in ${target}.\n`);
    report.closeCoordinates.forEach((c, i) => {
      console.log(`   ${i + 1}. "${c.brewery1Name}" [${c.brewery1Id}] vs "${c.brewery2Name}" [${c.brewery2Id}]`);
      console.log(`      Distance: ${c.distanceMeters} meters apart`);
      console.log(`      Coords: (${c.brewery1Coords.lat}, ${c.brewery1Coords.lng}) vs (${c.brewery2Coords.lat}, ${c.brewery2Coords.lng})`);
    });
    console.log('');
  }

  // Section 4: Missing or Invalid Coordinates
  if (report.invalidCoordinates.length > 0) {
    console.log(`🗺️  MISSING / OUT-OF-BOUNDS COORDINATES (${report.invalidCoordinates.length})`);
    console.log(`   Action: Provide valid latitude/longitude within Maryland in ${target}.\n`);
    report.invalidCoordinates.forEach((coord, i) => {
      console.log(`   ${i + 1}. "${coord.breweryName}" [${coord.breweryId}]`);
      console.log(`      Issue: ${coord.reason}`);
      console.log(`      Details: ${coord.details}`);
    });
    console.log('');
  }

  // Section 5: Hours Issues
  if (report.invalidHours.length > 0) {
    console.log(`⏰ MISSING OR INVALID HOURS (${report.invalidHours.length})`);
    console.log(`   Action: Populate structured 24h operating hours in ${target}.\n`);
    report.invalidHours.forEach((h, i) => {
      console.log(`   ${i + 1}. "${h.breweryName}" [${h.breweryId}]`);
      console.log(`      Issue: ${h.issueType}`);
      console.log(`      Details: ${h.details}`);
    });
    console.log('');
  }

  // Section 6: Missing Contact Info & Images
  if (report.missingContactAndMedia.length > 0) {
    console.log(`📞 MISSING CONTACT INFO OR IMAGES (${report.missingContactAndMedia.length})`);
    console.log(`   Action: Update website, phone, image asset, or social links in ${target}.\n`);
    report.missingContactAndMedia.forEach((m, i) => {
      const missingList: string[] = [];
      if (m.missingWebsite) missingList.push('Website');
      if (m.missingPhone) missingList.push('Phone');
      if (m.missingImage) missingList.push('Image');
      if (m.missingSocialLinks) missingList.push('Social Links');

      console.log(`   ${i + 1}. "${m.breweryName}" [${m.breweryId}]`);
      if (missingList.length > 0) {
        console.log(`      Missing: ${missingList.join(', ')}`);
      }
      if (m.invalidUrls.length > 0) {
        console.log(`      Invalid URLs: ${m.invalidUrls.join('; ')}`);
      }
    });
    console.log('');
  }

  // Section 7: Data Freshness & Verification
  if (report.verificationIssues.length > 0) {
    console.log(`🔍 STALE OR UNVERIFIED RECORDS (${report.verificationIssues.length})`);
    console.log(`   Action: Re-verify taproom details and update lastVerified date in ${target}.\n`);
    report.verificationIssues.forEach((v, i) => {
      console.log(`   ${i + 1}. "${v.breweryName}" [${v.breweryId}]`);
      console.log(`      Category: ${v.freshnessCategory} (${v.issue})`);
      console.log(`      Details: ${v.details}`);
    });
    console.log('');
  }

  // Section 8: Closed / Inactive Breweries
  if (report.closedOrInactiveBreweries.length > 0) {
    console.log(`🚫 CLOSED / INACTIVE BREWERIES (${report.closedOrInactiveBreweries.length})`);
    console.log(`   Action: Monitor status notes or verify permanent closure in ${target}.\n`);
    report.closedOrInactiveBreweries.forEach((c, i) => {
      console.log(`   ${i + 1}. "${c.name}" [${c.id}] - Status: ${c.status}`);
      if (c.statusNotes) console.log(`      Notes: ${c.statusNotes}`);
    });
    console.log('');
  }

  // Section 9: Broken Reference Integrity
  if (report.brokenReferences.length > 0) {
    console.log(`🔗 BROKEN TRAIL / GUIDE BREWERY REFERENCES (${report.brokenReferences.length})`);
    console.log(`   Action: Update dangling brewery references in ${target} trails/guides.\n`);
    report.brokenReferences.forEach((r, i) => {
      console.log(`   ${i + 1}. Source: ${r.sourceType.toUpperCase()} "${r.sourceName}" [${r.sourceIdOrSlug}]`);
      console.log(`      Referenced Brewery Ref: "${r.referencedBreweryRef}" (Not Found)`);
      console.log(`      Location: ${r.locationDetails}`);
    });
    console.log('');
  }

  // Final Health Rating
  console.log('================================================================');
  if (!hasCriticalAuditFailures(report)) {
    console.log('✅ AUDIT PASSED: No critical schema, duplicate, or reference errors.');
  } else {
    console.log('⚠️  AUDIT WARNINGS DETECTED: Address flagged items before release.');
  }
  console.log('================================================================\n');
}

async function main() {
  const options = parseAuditArgs(process.argv.slice(2));

  if (!options.json) {
    printHeader(options.mock);
  }

  const outcome = await runBreweryAudit(options);

  if (outcome.error) {
    printAuditError(outcome, options);
  } else if (outcome.report) {
    if (options.json) {
      console.log(JSON.stringify(outcome.report, null, 2));
    } else {
      printHumanReadableReport(outcome.report, outcome.source);
    }

    if (options.strict && hasCriticalAuditFailures(outcome.report) && !options.json) {
      console.error(
        '❌ Audit failed in strict mode due to critical schema errors, duplicates, or broken references.\n'
      );
    }
  }

  process.exit(outcome.exitCode);
}

main().catch((err) => {
  console.error('Fatal audit error:', err);
  process.exit(1);
});
