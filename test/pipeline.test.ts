// Tests the 2 entry points: fetch.ts, which writes stats.json, and render.ts, which reads it.

import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import type { Card } from '../src/cards/index.ts';
import { renderCard } from '../src/cards/utils/index.ts';
import { fetchStats, readLastStats } from '../src/fetch.ts';
import type { Fetcher } from '../src/fetchers/index.ts';
import { renderCards } from '../src/render.ts';
import { itemAt, type Platform, usernames } from '../src/shared/index.ts';
import { findTheme } from '../src/themes/index.ts';
import { sampleEntry, sampleStats, theme } from './helpers/samples.ts';

const CONFIG = {
  github: { username: 'sample-user' },
  platforms: { leetcode: { username: 'sample-user' }, codeforces: { username: 'sample-user' } },
};

const now = () => new Date('2026-12-15T06:00:00Z');
const noNetwork = () => {
  throw new Error('The tests must make no network calls');
};
const good =
  (platform: Platform): Fetcher =>
  () =>
    Promise.resolve(sampleEntry(platform).data);
const broken =
  (message: string): Fetcher =>
  () =>
    Promise.reject(new Error(message));

// A log that keeps its lines.
function keepLog() {
  const lines: string[] = [];
  const log = (line: string) => {
    lines.push(line);
  };
  return { lines, log };
}

test('usernames come from profile-config.json', () => {
  const config = {
    github: { username: 'gh-user' },
    platforms: { leetcode: { username: 'lc-user' }, codeforces: { username: 'cf-user' } },
  };
  assert.deepEqual(usernames(config), {
    github: 'gh-user',
    leetcode: 'lc-user',
    codeforces: 'cf-user',
    codechef: undefined,
  });
});

test('fetchStats runs each fetcher that has a username', async () => {
  const calls: string[] = [];
  const leetcode: Fetcher = (username) => {
    calls.push(username);
    return Promise.resolve(sampleEntry('leetcode').data);
  };
  const stats = await fetchStats(
    { platforms: { leetcode: { username: 'lc-user' } } },
    {
      fetchers: { leetcode, codechef: broken('must not run: no username') },
      fetch: noNetwork,
      now: () => new Date('2026-12-11T19:00:00.123Z'),
    },
  );
  assert.deepEqual(calls, ['lc-user']);
  assert.equal(stats.generatedAt, '2026-12-11T19:00:00Z');
  assert.deepEqual(Object.keys(stats.platforms), ['leetcode']);
  assert.equal(stats.platforms.leetcode?.stale, false);
});

test('fetchStats treats data that is not valid as a failed fetch', async () => {
  const { lines, log } = keepLog();
  const codeforces: Fetcher = () => Promise.resolve({ rating: 'high' });
  const config = { platforms: { codeforces: { username: 'cf-user' } } };
  await assert.rejects(
    fetchStats(config, { fetchers: { codeforces }, fetch: noNetwork, log }),
    /All platforms failed: codeforces/,
  );
  assert.match(lines.join('\n'), /codeforces: the fetch failed[\s\S]*The data is not valid/);
});

test('fetchStats runs the fetchers at the same time', async () => {
  const started: Platform[] = [];
  const gate = Promise.withResolvers<undefined>();
  const waiting =
    (platform: Platform): Fetcher =>
    async () => {
      started.push(platform);
      await gate.promise;
      return sampleEntry(platform).data;
    };
  const fetchers = { leetcode: waiting('leetcode'), codeforces: waiting('codeforces') };
  const run = fetchStats(CONFIG, { fetchers, fetch: noNetwork, now });
  await new Promise((resolve) => {
    setImmediate(resolve);
  });
  assert.deepEqual(started, ['leetcode', 'codeforces']);
  gate.resolve(undefined);
  assert.deepEqual(Object.keys((await run).platforms), ['leetcode', 'codeforces']);
});

test('fetchStats keeps the last values of 1 failed platform and marks them as old', async () => {
  const last = sampleStats();
  const { lines, log } = keepLog();
  const fetchers = {
    github: good('github'),
    leetcode: broken('LeetCode is down'),
    codeforces: good('codeforces'),
  };
  const stats = await fetchStats(CONFIG, { fetchers, fetch: noNetwork, now, last, log });
  assert.deepEqual(Object.keys(stats.platforms), ['github', 'leetcode', 'codeforces']);
  assert.deepEqual(stats.platforms.leetcode, { ...last.platforms.leetcode, stale: true });
  assert.equal(stats.platforms.github?.stale, false);
  assert.equal(stats.platforms.github.fetchedAt, '2026-12-15T06:00:00Z');
  assert.equal(lines.length, 1);
  assert.match(
    itemAt(lines, 0),
    /^leetcode: the fetch failed\. Kept the values from .*\n {2}LeetCode is down$/,
  );
});

test('fetchStats fails when all platforms fail, also with last values', async () => {
  const fetchers = { github: broken('a'), leetcode: broken('b'), codeforces: broken('c') };
  const { log } = keepLog();
  await assert.rejects(
    fetchStats(CONFIG, { fetchers, fetch: noNetwork, last: sampleStats(), log }),
    /All platforms failed: github, leetcode, codeforces\./,
  );
});

test('fetchStats gives no entry to a failed platform with no last values', async () => {
  const { lines, log } = keepLog();
  const fetchers = { github: good('github'), leetcode: broken('LeetCode is down') };
  const stats = await fetchStats(CONFIG, { fetchers, fetch: noNetwork, now, last: null, log });
  assert.deepEqual(Object.keys(stats.platforms), ['github']);
  assert.match(itemAt(lines, 0), /leetcode: the fetch failed\. No last values/);
});

test('fetchStats does not use the last values of a different username', async () => {
  const last = sampleStats();
  assert.ok(last.platforms.leetcode);
  last.platforms.leetcode.username = 'old-user';
  const fetchers = { github: good('github'), leetcode: broken('LeetCode is down') };
  const { log } = keepLog();
  const stats = await fetchStats(CONFIG, { fetchers, fetch: noNetwork, now, last, log });
  assert.equal(stats.platforms.leetcode, undefined);
});

test('readLastStats returns null when there is no last stats.json', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'spc-'));
  assert.equal(await readLastStats(join(folder, 'stats.json')), null);
});

test('readLastStats returns the stats, or null for a file that is not valid', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'spc-'));
  const goodPath = join(folder, 'good.json');
  writeFileSync(goodPath, JSON.stringify(sampleStats()));
  assert.deepEqual(await readLastStats(goodPath), sampleStats());

  const { lines, log } = keepLog();
  const badPath = join(folder, 'bad.json');
  writeFileSync(badPath, '{ not json');
  assert.equal(await readLastStats(badPath, { log }), null);
  writeFileSync(badPath, JSON.stringify({ schemaVersion: 1 }));
  assert.equal(await readLastStats(badPath, { log }), null);
  assert.equal(lines.length, 2);
});

test('renderCards makes one file for each card whose platform has data', () => {
  const cards: Card[] = [
    {
      name: 'leetcode',
      platform: 'leetcode',
      render: ({ username }, { name }) => `<svg>${username} ${name}</svg>`,
    },
    { name: 'unknown', platform: 'codeforces', render: () => '<svg/>' },
  ];
  const stats = sampleStats();
  delete stats.platforms.codeforces;
  assert.deepEqual(renderCards(stats, theme, { cards }), {
    'leetcode.svg': '<svg>sample-user tokyonight</svg>',
  });
});

test('renderCards adds "Last updated <date>" to a card with old values', () => {
  const parts = { width: 100, height: 50, label: 'LeetCode', defs: '', body: '<rect/>' };
  const render = () => renderCard({ ...parts, animations: {} });
  const cards: Card[] = [{ name: 'leetcode', platform: 'leetcode', render }];
  const stats = sampleStats();
  assert.ok(stats.platforms.leetcode);
  stats.platforms.leetcode.fetchedAt = '2026-12-01T06:00:00Z';
  const card = () => renderCards(stats, theme, { cards })['leetcode.svg'] ?? '';

  stats.platforms.leetcode.stale = true;
  assert.match(card(), /height="76" viewBox="0 0 100 76"/);
  assert.match(card(), /<clipPath id="card"><rect width="100" height="76"/);
  assert.match(card(), /aria-label="LeetCode\. Last updated 1 Dec 2026"/);
  assert.match(card(), />Last updated 1 Dec 2026<\/text>/);

  stats.platforms.leetcode.stale = false;
  assert.doesNotMatch(card(), /Last updated/);
});

test('renderCards fails on a stats file that is not valid', () => {
  assert.throws(
    () => renderCards({ schemaVersion: 1 }, theme, { cards: [] }),
    /stats\.json is not valid/,
  );
});

test('an unknown theme fails, and the error lists the themes', () => {
  assert.throws(() => findTheme('../secret'), /Unknown theme: .*The themes are: tokyonight/);
});
