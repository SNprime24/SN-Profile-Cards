import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { usernames } from '../src/config.js';
import { fetchStats } from '../src/fetch.js';
import { renderCards } from '../src/render.js';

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

test('fetchStats fails when a fetcher returns data that is not valid', async () => {
  const fetchers = { codeforces: async () => ({ rating: 'high' }) };
  await assert.rejects(
    fetchStats({ platforms: { codeforces: { username: 'cf-user' } } }, { fetchers, fetch: noNetwork }),
    /stats\.json is not valid/,
  );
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

test('renderCards fails on a stats file that is not valid', () => {
  assert.throws(() => renderCards({ schemaVersion: 1 }, null, { cards: [] }), /stats\.json is not valid/);
});
