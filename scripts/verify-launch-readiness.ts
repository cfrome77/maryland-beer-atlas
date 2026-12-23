import { checkLaunchEnvironment, type LaunchCheck } from '../lib/launch/readiness';

interface Options {
  live: boolean;
  strict: boolean;
  json: boolean;
}

function parseOptions(argv: string[]): Options {
  return {
    live: argv.includes('--live'),
    strict: argv.includes('--strict'),
    json: argv.includes('--json'),
  };
}

async function fetchText(url: string, timeoutMs = 15_000): Promise<{ status: number; body: string; headers: Headers }> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      redirect: 'follow',
      headers: { 'user-agent': 'MarylandBeerAtlasLaunchCheck/1.0' },
    });
    return { status: response.status, body: await response.text(), headers: response.headers };
  } finally {
    clearTimeout(timeout);
  }
}

async function liveChecks(siteUrl: string): Promise<LaunchCheck[]> {
  const checks: LaunchCheck[] = [];
  const site = siteUrl.replace(/\/$/, '');

  try {
    const health = await fetchText(`${site}/api/health`);
    if (health.status !== 200) {
      checks.push({ level: 'error', key: 'live:health', message: `/api/health returned HTTP ${health.status}.` });
    } else {
      const payload = JSON.parse(health.body) as { status?: string; degradedReasons?: string[] };
      if (payload.status === 'healthy') {
        checks.push({ level: 'info', key: 'live:health', message: '/api/health is healthy.' });
      } else {
        checks.push({
          level: 'error',
          key: 'live:health',
          message: `/api/health reports ${payload.status ?? 'unknown'}: ${(payload.degradedReasons ?? []).join(' ') || 'no reasons provided'}`,
        });
      }
    }
  } catch (error) {
    checks.push({ level: 'error', key: 'live:health', message: `Could not reach /api/health: ${(error as Error).message}` });
  }

  try {
    const robots = await fetchText(`${site}/robots.txt`);
    if (robots.status !== 200 || !robots.body.includes(`Sitemap: ${site}/sitemap.xml`)) {
      checks.push({ level: 'error', key: 'live:robots', message: 'robots.txt is missing the production sitemap URL.' });
    } else {
      checks.push({ level: 'info', key: 'live:robots', message: 'robots.txt points at the production sitemap.' });
    }
  } catch (error) {
    checks.push({ level: 'error', key: 'live:robots', message: `Could not read robots.txt: ${(error as Error).message}` });
  }

  try {
    const sitemap = await fetchText(`${site}/sitemap.xml`);
    if (sitemap.status !== 200 || !sitemap.body.includes('<urlset') || !sitemap.body.includes(site)) {
      checks.push({ level: 'error', key: 'live:sitemap', message: 'sitemap.xml is missing or does not use the production origin.' });
    } else {
      checks.push({ level: 'info', key: 'live:sitemap', message: 'sitemap.xml is present and uses the production origin.' });
    }
  } catch (error) {
    checks.push({ level: 'error', key: 'live:sitemap', message: `Could not read sitemap.xml: ${(error as Error).message}` });
  }

  try {
    const home = await fetchText(`${site}/`);
    if (home.status !== 200) {
      checks.push({ level: 'error', key: 'live:home', message: `Homepage returned HTTP ${home.status}.` });
    } else {
      if (!home.body.includes(`rel="canonical" href="${site}`)) {
        checks.push({ level: 'warning', key: 'live:canonical', message: 'Homepage canonical URL does not match NEXT_PUBLIC_SITE_URL.' });
      }
      if (!/property="og:image" content="https?:\/\//.test(home.body)) {
        checks.push({ level: 'warning', key: 'live:og', message: 'Homepage is missing an absolute og:image.' });
      }
    }
  } catch (error) {
    checks.push({ level: 'error', key: 'live:home', message: `Could not reach the homepage: ${(error as Error).message}` });
  }

  try {
    const brewery = await fetchText(`${site}/breweries/1623-brewing`);
    if (brewery.status !== 200) {
      checks.push({ level: 'error', key: 'live:brewery', message: `Brewery page returned HTTP ${brewery.status}.` });
    } else if (!/property="og:image" content="https?:\/\//.test(brewery.body)) {
      checks.push({ level: 'warning', key: 'live:brewery-og', message: 'Brewery page is missing an absolute og:image.' });
    }
  } catch (error) {
    checks.push({ level: 'error', key: 'live:brewery', message: `Could not reach a brewery page: ${(error as Error).message}` });
  }

  try {
    const missing = await fetchText(`${site}/this-page-should-not-exist-${Date.now()}`);
    if (missing.status !== 404) {
      checks.push({ level: 'error', key: 'live:404', message: `Unknown paths return HTTP ${missing.status}, not 404.` });
    }
    if (!missing.body.includes('noindex')) {
      checks.push({ level: 'warning', key: 'live:404-noindex', message: '404 page is missing a noindex robots tag.' });
    }
  } catch (error) {
    checks.push({ level: 'warning', key: 'live:404', message: `Could not verify the 404 page: ${(error as Error).message}` });
  }

  try {
    const url = new URL(site);
    if (!url.hostname.startsWith('www.')) {
      const www = await fetch(`https://www.${url.hostname}${url.pathname}`, { redirect: 'manual' });
      const location = www.headers.get('location') ?? '';
      if (![301, 308].includes(www.status) || !location.startsWith(site)) {
        checks.push({
          level: 'warning',
          key: 'live:www',
          message: `www host does not permanently redirect to ${site} (status ${www.status}).`,
        });
      }
    }
  } catch (error) {
    checks.push({ level: 'warning', key: 'live:www', message: `Could not verify the www redirect: ${(error as Error).message}` });
  }

  return checks;
}

function printChecks(checks: LaunchCheck[]) {
  const icons = { error: '❌', warning: '⚠️ ', info: '✅' } as const;
  for (const check of checks) {
    console.log(`${icons[check.level]} ${check.message}`);
  }
}

async function main() {
  const options = parseOptions(process.argv.slice(2));
  const environment = checkLaunchEnvironment(process.env);
  const checks = [...environment.checks];
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, '') ?? '';

  if (options.live && siteUrl) {
    checks.push(...(await liveChecks(siteUrl)));
  }

  const errors = checks.filter((check) => check.level === 'error');
  const warnings = checks.filter((check) => check.level === 'warning');

  if (options.json) {
    console.log(JSON.stringify({ checks, errors: errors.length, warnings: warnings.length }, null, 2));
  } else {
    console.log('\nMaryland Beer Atlas — launch readiness\n');
    printChecks(checks);
    console.log(`\n${errors.length} error(s), ${warnings.length} warning(s)`);
    if (!options.live) {
      console.log('Run with --live after deployment to check the public health, SEO, OG, 404, and www redirect.');
    }
  }

  if (errors.length > 0 || (options.strict && warnings.length > 0)) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
