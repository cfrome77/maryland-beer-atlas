import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SOURCE_DIRECTORIES = ['app', 'components', 'lib', 'sanity', 'scripts'];
const SOURCE_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs']);
const BLANK_TARGET = /target\s*=\s*(?:"_blank"|'_blank'|\{\s*["']_blank["']\s*\})/;

function isTestFile(filePath: string): boolean {
  return (
    /(^|[\\/])__tests__([\\/]|$)/.test(filePath) ||
    /\.(test|spec)\.[^.]+$/.test(filePath)
  );
}

function collectSourceFiles(directory: string): string[] {
  const absoluteDirectory = path.join(ROOT, directory);
  if (!fs.existsSync(absoluteDirectory)) return [];

  return fs.readdirSync(absoluteDirectory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(absoluteDirectory, entry.name);
    if (entry.isDirectory()) {
      return collectSourceFiles(path.relative(ROOT, entryPath));
    }
    if (!SOURCE_EXTENSIONS.has(path.extname(entry.name))) return [];
    if (isTestFile(entryPath)) return [];
    return [entryPath];
  });
}

function openingTags(source: string): string[] {
  return source.match(/<[A-Za-z][A-Za-z0-9.]*(?:\s[^<>]*)?>/g) ?? [];
}

function blankTargetTags(source: string): string[] {
  return openingTags(source).filter((tag) => BLANK_TARGET.test(tag));
}

function relTokens(tag: string): string[] {
  const match = tag.match(/rel\s*=\s*["']([^"']*)["']/);
  return match ? match[1].toLowerCase().split(/\s+/).filter(Boolean) : [];
}

function hasSafeRel(tag: string): boolean {
  const tokens = relTokens(tag);
  return tokens.includes('noopener') && tokens.includes('noreferrer');
}

describe('external links', () => {
  it('detects unsafe new-tab links', () => {
    expect(hasSafeRel('<a href="https://example.com" target="_blank">')).toBe(false);
    expect(
      hasSafeRel('<a href="https://example.com" target="_blank" rel="noopener">')
    ).toBe(false);
    expect(
      hasSafeRel(
        '<a href="https://example.com" target="_blank" rel="noopener noreferrer">'
      )
    ).toBe(true);
  });

  it('marks every target="_blank" link with rel="noopener noreferrer"', () => {
    const violations: string[] = [];
    let auditedLinks = 0;

    for (const file of SOURCE_DIRECTORIES.flatMap(collectSourceFiles)) {
      const source = fs.readFileSync(file, 'utf8');
      for (const tag of blankTargetTags(source)) {
        auditedLinks += 1;
        if (!hasSafeRel(tag)) {
          violations.push(`${path.relative(ROOT, file)}: ${tag.replace(/\s+/g, ' ').trim()}`);
        }
      }
    }

    expect(auditedLinks).toBeGreaterThan(0);
    expect(violations).toEqual([]);
  });
});
