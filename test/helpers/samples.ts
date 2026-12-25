// Sample data and small helpers that many tests use.

import { readFileSync } from 'node:fs';

import {
  type Platform,
  type PlatformData,
  type PlatformEntry,
  parseStats,
  type Stats,
} from '../../src/shared/index.ts';
import { findTheme } from '../../src/themes/index.ts';

const TIME = '2026-12-15T12:00:00Z';

export const theme = findTheme('tokyonight');

export const readText = (path: string): string =>
  readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

export const readJson = (path: string): unknown => JSON.parse(readText(path));

// A new copy of the sample stats, so that a test can change it.
export const sampleStats = (): Stats => parseStats(readJson('fixtures/sample-stats.json'));

// The entry of a platform in the sample stats.
export function sampleEntry<P extends Platform>(platform: P): PlatformEntry<P> {
  const entry = sampleStats().platforms[platform];
  if (!entry) throw new Error(`The sample stats have no ${platform}`);
  return entry;
}

// Stats with one platform. The data is from a sample player.
export const statsWith = <P extends Platform>(platform: P, data: PlatformData<P>) => ({
  schemaVersion: 1,
  generatedAt: TIME,
  platforms: { [platform]: { username: 'sample-user', fetchedAt: TIME, stale: false, data } },
});

// The number of matches of a pattern with the `g` flag.
export const countOf = (text: string, pattern: RegExp): number => text.match(pattern)?.length ?? 0;

export const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status });

// An answer of a fake site. An error makes the request fail.
export type Answer = Response | Error;

export function give(answer: Answer): Promise<Response> {
  return answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer);
}

export const noWait = (): Promise<void> => Promise.resolve();
