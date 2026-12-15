import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';

import { renderCard } from '../src/cards/utils/card.js';
import { usernames } from '../src/config.js';
import { fetchStats, readLastStats } from '../src/fetch.js';
import { renderCards } from '../src/render.js';
import tokyonight from '../src/themes/tokyonight.js';

const fixture = () => JSON.parse(readFileSync(new URL('../fixtures/sample-stats.json', import.meta.url), 'utf8'));
const noNetwork = () => { throw new Error('The tests must make no network calls'); };

test('usernames come from profile-config.json', () => {
  const config = {
    github: { username: 'gh-user' },
    platforms: { leetcode: { username: 'lc-user' }, codeforces: { username: 'cf-user' } },
  };
  assert.deepEqual(usernames(config), { github: 'gh-user', leetcode: 'lc-user', codeforces: 'cf-user', codechef: undefined });
});

test('fetchStats runs each fetcher that has a username', async () => {
  const calls = [];
  const fetchers = {
    leetcode: async (username) => { calls.push(username); return fixture().platforms.leetcode.data; },
    codechef: async () => { throw new Error('must not run: no username'); },
  };
  const stats = await fetchStats(
    { platforms: { leetcode: { username: 'lc-user' } } },
    { fetchers, fetch: noNetwork, now: () => new Date('2026-12-11T19:00:00.123Z') },
  );
  assert.deepEqual(calls, ['lc-user']);
  assert.equal(stats.generatedAt, '2026-12-11T19:00:00Z');
  assert.deepEqual(Object.keys(stats.platforms), ['leetcode']);
  assert.equal(stats.platforms.leetcode.stale, false);
});

test('fetchStats treats data that is not valid as a failed fetch', async () => {
  const fetchers = { codeforces: async () => ({ rating: 'high' }) };
  const logs = [];
  await assert.rejects(
    fetchStats({ platforms: { codeforces: { username: 'cf-user' } } }, { fetchers, fetch: noNetwork, log: (line) => logs.push(line) }),
    /All platforms failed: codeforces/,
  );
  assert.match(logs.join('\n'), /codeforces: the fetch failed[\s\S]*The data is not valid/);
});

const CONFIG = { github: { username: 'sample-user' }, platforms: { leetcode: { username: 'sample-user' }, codeforces: { username: 'sample-user' } } };
const NOW = () => new Date('2026-12-15T06:00:00Z');
const good = (platform) => async () => fixture().platforms[platform].data;
const broken = (message) => async () => { throw new Error(message); };

test('fetchStats runs the fetchers at the same time', async () => {
  const started = [];
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const wait = (platform) => async () => { started.push(platform); await gate; return fixture().platforms[platform].data; };
  const run = fetchStats(CONFIG, { fetchers: { leetcode: wait('leetcode'), codeforces: wait('codeforces') }, fetch: noNetwork, now: NOW });
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(started, ['leetcode', 'codeforces']);
  release();
  assert.deepEqual(Object.keys((await run).platforms), ['leetcode', 'codeforces']);
});

test('fetchStats keeps the last values of 1 failed platform and marks them as old', async () => {
  const last = fixture();
  const logs = [];
  const stats = await fetchStats(CONFIG, {
    fetchers: { github: good('github'), leetcode: broken('LeetCode is down'), codeforces: good('codeforces') },
    fetch: noNetwork,
    now: NOW,
    last,
    log: (line) => logs.push(line),
  });
  assert.deepEqual(Object.keys(stats.platforms), ['github', 'leetcode', 'codeforces']);
  assert.deepEqual(stats.platforms.leetcode, { ...last.platforms.leetcode, stale: true });
  assert.equal(stats.platforms.github.stale, false);
  assert.equal(stats.platforms.github.fetchedAt, '2026-12-15T06:00:00Z');
  assert.equal(logs.length, 1);
  assert.match(logs[0], /^leetcode: the fetch failed\. Kept the values from .*\n {2}LeetCode is down$/);
});

test('fetchStats fails when all platforms fail, also with last values', async () => {
  await assert.rejects(
    fetchStats(CONFIG, {
      fetchers: { github: broken('a'), leetcode: broken('b'), codeforces: broken('c') },
      fetch: noNetwork,
      last: fixture(),
      log: () => {},
    }),
    /All platforms failed: github, leetcode, codeforces\./,
  );
});

test('fetchStats gives no entry to a failed platform with no last values', async () => {
  const logs = [];
  const stats = await fetchStats(CONFIG, {
    fetchers: { github: good('github'), leetcode: broken('LeetCode is down') },
    fetch: noNetwork,
    now: NOW,
    last: null,
    log: (line) => logs.push(line),
  });
  assert.deepEqual(Object.keys(stats.platforms), ['github']);
  assert.match(logs[0], /leetcode: the fetch failed\. No last values/);
});

test('fetchStats does not use the last values of a different username', async () => {
  const last = fixture();
  last.platforms.leetcode.username = 'old-user';
  const stats = await fetchStats(CONFIG, {
    fetchers: { github: good('github'), leetcode: broken('LeetCode is down') },
    fetch: noNetwork,
    now: NOW,
    last,
    log: () => {},
  });
  assert.equal(stats.platforms.leetcode, undefined);
});

test('readLastStats returns null when there is no last stats.json', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'spc-'));
  assert.equal(await readLastStats(join(folder, 'stats.json')), null);
});

test('readLastStats returns the stats, or null for a file that is not valid', async () => {
  const folder = mkdtempSync(join(tmpdir(), 'spc-'));
  const goodPath = join(folder, 'good.json');
  writeFileSync(goodPath, JSON.stringify(fixture()));
  assert.deepEqual(await readLastStats(goodPath), fixture());

  const logs = [];
  const badPath = join(folder, 'bad.json');
  writeFileSync(badPath, '{ not json');
  assert.equal(await readLastStats(badPath, { log: (line) => logs.push(line) }), null);
  writeFileSync(badPath, JSON.stringify({ schemaVersion: 1 }));
  assert.equal(await readLastStats(badPath, { log: (line) => logs.push(line) }), null);
  assert.equal(logs.length, 2);
});

test('renderCards makes one file for each card whose platform has data', () => {
  const cards = [
    { name: 'leetcode', platform: 'leetcode', render: (entry, theme) => `<svg>${entry.username} ${theme.name}</svg>` },
    { name: 'unknown', platform: 'codeforces', render: () => '<svg/>' },
  ];
  const stats = fixture();
  delete stats.platforms.codeforces;
  assert.deepEqual(renderCards(stats, { name: 'test' }, { cards }), { 'leetcode.svg': '<svg>sample-user test</svg>' });
});

test('renderCards adds "Last updated <date>" to a card with old values', () => {
  const card = { name: 'leetcode', platform: 'leetcode', render: () => renderCard({ width: 100, height: 50, label: 'LeetCode', defs: '', body: '<rect/>', animations: {} }) };
  const stats = fixture();
  stats.platforms.leetcode.stale = true;
  stats.platforms.leetcode.fetchedAt = '2026-12-01T06:00:00Z';
  const svg = renderCards(stats, tokyonight, { cards: [card] })['leetcode.svg'];
  assert.match(svg, /height="76" viewBox="0 0 100 76"/);
  assert.match(svg, /<clipPath id="card"><rect width="100" height="76"/);
  assert.match(svg, /aria-label="LeetCode\. Last updated 1 Dec 2026"/);
  assert.match(svg, />Last updated 1 Dec 2026<\/text>/);

  stats.platforms.leetcode.stale = false;
  assert.doesNotMatch(renderCards(stats, tokyonight, { cards: [card] })['leetcode.svg'], /Last updated/);
});

test('renderCards fails on a stats file that is not valid', () => {
  assert.throws(() => renderCards({ schemaVersion: 1 }, null, { cards: [] }), /stats\.json is not valid/);
});
