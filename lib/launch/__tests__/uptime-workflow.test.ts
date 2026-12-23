import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const workflow = readFileSync(resolve(process.cwd(), '.github/workflows/uptime.yml'), 'utf8');

describe('uptime workflow', () => {
  it('does not assume a production domain', () => {
    expect(workflow).not.toContain('marylandbeeratlas.com');
    expect(workflow).toContain('github.event.inputs.healthcheck_url || vars.HEALTHCHECK_URL');
  });

  it('skips cleanly until a health check URL is configured', () => {
    expect(workflow).toContain('enabled=false');
    expect(workflow).toContain('Uptime monitoring skipped');
  });

  it('gates the probe and alert steps on the configuration check', () => {
    const gates = workflow.match(/steps\.config\.outputs\.enabled == 'true'/g) ?? [];
    expect(gates).toHaveLength(4);
  });
});
