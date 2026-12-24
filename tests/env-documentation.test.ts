import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const SOURCE_ROOTS = ['app', 'components', 'lib', 'scripts'];
const SOURCE_FILES = ['middleware.ts', 'next.config.ts', 'sanity.config.ts', 'instrumentation.ts'];

// Set by Node, Next.js, or the hosting platform rather than by this project.
const PLATFORM_VARIABLES = new Set(['NODE_ENV', 'NEXT_RUNTIME', 'NEXT_PHASE']);

const ENV_REFERENCE = /process\.env\.([A-Z0-9_]+)|process\.env\[['"]([A-Z0-9_]+)['"]\]/g;

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) {
      return entry === '__tests__' || entry === 'node_modules' ? [] : walk(path);
    }
    return /\.(ts|tsx|mjs|js)$/.test(entry) && !entry.includes('.test.') ? [path] : [];
  });
}

function sourceFiles(): string[] {
  const roots = SOURCE_ROOTS.map((dir) => join(ROOT, dir)).filter((dir) => statSync(dir, { throwIfNoEntry: false })?.isDirectory());
  return [
    ...roots.flatMap(walk),
    ...SOURCE_FILES.map((file) => join(ROOT, file)).filter((file) => statSync(file, { throwIfNoEntry: false })?.isFile()),
  ];
}

function referencedVariables(): Map<string, string[]> {
  const references = new Map<string, string[]>();
  for (const file of sourceFiles()) {
    const source = readFileSync(file, 'utf8');
    for (const match of source.matchAll(ENV_REFERENCE)) {
      const name = match[1] ?? match[2];
      references.set(name, [...(references.get(name) ?? []), relative(ROOT, file)]);
    }
  }
  return references;
}

function documentedIn(document: string, name: string): boolean {
  return new RegExp(`\\b${name}\\b`).test(document);
}

function assignedVariables(envExample: string): string[] {
  return envExample
    .split('\n')
    .map((line) => /^([A-Z0-9_]+)=/.exec(line.trim())?.[1])
    .filter((name): name is string => Boolean(name));
}

describe('environment documentation', () => {
  const readme = readFileSync(join(ROOT, 'README.md'), 'utf8');
  const envExample = readFileSync(join(ROOT, '.env.example'), 'utf8');
  const referenced = referencedVariables();

  it('finds the environment references it is meant to police', () => {
    expect(referenced.size).toBeGreaterThan(15);
  });

  it('documents every variable the source reads in README and .env.example', () => {
    const missing = [...referenced.keys()]
      .filter((name) => !PLATFORM_VARIABLES.has(name))
      .filter((name) => !documentedIn(readme, name) || !documentedIn(envExample, name))
      .map((name) => `${name} (${[...new Set(referenced.get(name))].join(', ')})`);

    expect(missing).toEqual([]);
  });

  it('documents every variable .env.example assigns', () => {
    const undocumented = assignedVariables(envExample).filter((name) => !documentedIn(readme, name));

    expect(undocumented).toEqual([]);
  });
});
