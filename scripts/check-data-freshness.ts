import './setup-env';
import { canonicalBreweries } from '../lib/data/mock-data';
import {
  FRESH_THRESHOLD_DAYS,
  STALE_THRESHOLD_DAYS,
  getDataFreshnessInfo,
} from '../lib/utils/freshness';
import {
  VERIFICATION_CADENCE,
  VerificationField,
  isVerificationDue,
} from '../lib/constants/data-verification';

interface FreshnessIssue {
  breweryId: string;
  breweryName: string;
  field: VerificationField | 'lastVerified';
  lastChecked: string | null;
  cadenceDays: number;
  message: string;
}

const isJsonMode = process.argv.includes('--json');

function fieldLastChecked(
  brewery: (typeof canonicalBreweries)[number],
  field: VerificationField
): string | null {
  if (field === 'status') {
    return brewery.verification?.general?.checkedAt || brewery.lastVerified || null;
  }
  return brewery.verification?.[field]?.checkedAt || brewery.lastVerified || null;
}

function main() {
  const targetDate = new Date();
  const issues: FreshnessIssue[] = [];

  for (const brewery of canonicalBreweries) {
    const freshness = getDataFreshnessInfo(brewery, targetDate);
    const daysSinceVerified = freshness.daysSinceVerified;
    const dateIsOutdated =
      daysSinceVerified === null || daysSinceVerified > STALE_THRESHOLD_DAYS;
    const dateIsStale =
      brewery.verificationStatus === 'Verified' &&
      daysSinceVerified !== null &&
      daysSinceVerified > FRESH_THRESHOLD_DAYS;

    if (dateIsOutdated || dateIsStale) {
      issues.push({
        breweryId: brewery.id,
        breweryName: brewery.name,
        field: 'lastVerified',
        lastChecked: brewery.lastVerified || null,
        cadenceDays: VERIFICATION_CADENCE.hours.intervalDays,
        message: `Overall record is ${freshness.freshnessCategory}: ${freshness.freshnessSummary}`,
      });
    }

    for (const cadence of Object.values(VERIFICATION_CADENCE)) {
      const lastChecked = fieldLastChecked(brewery, cadence.field);
      if (isVerificationDue(lastChecked, cadence.field, targetDate)) {
        issues.push({
          breweryId: brewery.id,
          breweryName: brewery.name,
          field: cadence.field,
          lastChecked,
          cadenceDays: cadence.intervalDays,
          message: lastChecked
            ? `${cadence.label} was last checked ${lastChecked}; cadence is ${cadence.intervalDays} days.`
            : `${cadence.label} has no checked date; cadence is ${cadence.intervalDays} days.`,
        });
      }
    }
  }

  if (isJsonMode) {
    console.log(
      JSON.stringify(
        {
          targetDate: targetDate.toISOString().slice(0, 10),
          breweryCount: canonicalBreweries.length,
          issueCount: issues.length,
          issues,
        },
        null,
        2
      )
    );
  } else if (issues.length === 0) {
    console.log(
      `✅ All ${canonicalBreweries.length} canonical brewery records are within the verification cadence.`
    );
  } else {
    console.error(
      `❌ ${issues.length} verification issue(s) found across ${canonicalBreweries.length} canonical brewery records.\n`
    );
    for (const issue of issues) {
      console.error(`- ${issue.breweryName} (${issue.breweryId}) [${issue.field}]`);
      console.error(`  ${issue.message}`);
    }
    console.error('\nRefresh the affected lastVerified/checkedAt dates in lib/data/mock-data.ts,');
    console.error('then rerun this check. See docs/data-operations.md for the cadence and runbook.');
  }

  process.exit(issues.length === 0 ? 0 : 1);
}

main();
