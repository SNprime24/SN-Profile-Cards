import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { PLATFORMS, SCHEMA_VERSION, validateStats } from '../src/schema.js';

const fixture = () => JSON.parse(readFileSync(new URL('../fixtures/sample-stats.json', import.meta.url), 'utf8'));

function errorsAfter(change) {
  const stats = fixture();
  change(stats);
  return validateStats(stats);
}

test('the sample fixture agrees with the schema', () => {
  assert.deepEqual(validateStats(fixture()), []);
});

test('the sample fixture has all platforms', () => {
  assert.deepEqual(Object.keys(fixture().platforms).sort(), [...PLATFORMS].sort());
});

test('a stats file with no platforms is valid', () => {
  assert.deepEqual(validateStats({ schemaVersion: SCHEMA_VERSION, generatedAt: '2026-12-11T19:00:00Z', platforms: {} }), []);
});

test('a different schemaVersion is an error', () => {
  assert.match(errorsAfter((s) => { s.schemaVersion = 2; }).join(), /\$\.schemaVersion: must be 1/);
});

test('a missing field is an error', () => {
  const errors = errorsAfter((s) => { delete s.platforms.github.fetchedAt; });
  assert.deepEqual(errors, ['$.platforms.github.fetchedAt: missing field']);
});

test('an unknown field is an error', () => {
  const errors = errorsAfter((s) => { s.platforms.leetcode.data.streak = 3; });
  assert.deepEqual(errors, ['$.platforms.leetcode.data.streak: unknown field']);
});

test('an unknown platform is an error', () => {
  assert.match(errorsAfter((s) => { s.platforms.atcoder = {}; }).join(), /\$\.platforms\.atcoder: unknown field/);
});

test('stale must be a boolean', () => {
  assert.match(errorsAfter((s) => { s.platforms.codechef.stale = 'yes'; }).join(), /stale: must be a boolean/);
});

test('times must be UTC', () => {
  assert.match(errorsAfter((s) => { s.generatedAt = '2026-12-11T19:00:00+05:30'; }).join(), /generatedAt: must be a UTC time/);
});

test('dates must be YYYY-MM-DD', () => {
  const errors = errorsAfter((s) => { s.platforms.codeforces.data.history[0].date = '10/01/2026'; });
  assert.match(errors.join(), /history\[0\]\.date: must be a date/);
});

test('counts must be integers of 0 or more', () => {
  assert.match(errorsAfter((s) => { s.platforms.github.data.followers = -1; }).join(), /followers: must be 0 or more/);
  assert.match(errorsAfter((s) => { s.platforms.github.data.followers = 1.5; }).join(), /followers: must be an integer/);
});

test('a LeetCode difficulty must be Easy, Medium or Hard', () => {
  assert.match(errorsAfter((s) => { s.platforms.leetcode.data.recent[0].difficulty = 'easy'; }).join(), /difficulty: must be one of Easy, Medium, Hard/);
});

test('null is an error, except in a nullable field', () => {
  assert.deepEqual(errorsAfter((s) => { s.platforms.leetcode.data.contest = null; }), []);
  assert.match(errorsAfter((s) => { s.platforms.leetcode.data.solved = null; }).join(), /solved: must not be null/);
});
