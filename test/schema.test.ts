// Tests the check of stats.json.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { PLATFORMS, SCHEMA_VERSION, validateStats } from '../src/shared/schema.ts';
import { readJson, sampleStats } from './helpers/samples.ts';

// The problems in the sample stats after one value changes. `path` has the keys to the value,
// and an undefined value deletes the field.
function problemsAfter(path: string, value: unknown): string[] {
  const stats = readJson('fixtures/sample-stats.json');
  const keys = path.split('.');
  const last = keys.pop() ?? '';
  const parent = keys.reduce<unknown>((item, key) => Reflect.get(Object(item), key), stats);
  assert.ok(typeof parent === 'object' && parent !== null, `no object at ${path}`);
  if (value === undefined) Reflect.deleteProperty(parent, last);
  else Reflect.set(parent, last, value);
  return validateStats(stats);
}

test('the sample fixture agrees with the schema', () => {
  assert.deepEqual(validateStats(readJson('fixtures/sample-stats.json')), []);
});

test('the sample fixture has all platforms', () => {
  assert.deepEqual(Object.keys(sampleStats().platforms).sort(), [...PLATFORMS].sort());
});

test('a stats file with no platforms is valid', () => {
  const stats = { schemaVersion: SCHEMA_VERSION, generatedAt: '2026-12-11T19:00:00Z' };
  assert.deepEqual(validateStats({ ...stats, platforms: {} }), []);
});

test('a missing field is an error', () => {
  assert.deepEqual(problemsAfter('platforms.github.fetchedAt', undefined), [
    '$.platforms.github.fetchedAt: missing field',
  ]);
});

test('an unknown field is an error', () => {
  assert.deepEqual(problemsAfter('platforms.leetcode.data.streak', 3), [
    '$.platforms.leetcode.data.streak: unknown field',
  ]);
});

const WRONG_VALUES: readonly (readonly [string, path: string, value: unknown, error: RegExp])[] = [
  ['a different schemaVersion', 'schemaVersion', 2, /\$\.schemaVersion: must be 1/],
  ['an unknown platform', 'platforms.atcoder', {}, /\$\.platforms\.atcoder: unknown field/],
  ['stale as a text', 'platforms.codechef.stale', 'yes', /stale: must be a boolean/],
  [
    'a time that is not UTC',
    'generatedAt',
    '2026-12-11T19:00:00+05:30',
    /generatedAt: must be a UTC time/,
  ],
  [
    'a date that is not YYYY-MM-DD',
    'platforms.codeforces.data.history.0.date',
    '10/01/2026',
    /history\[0\]\.date: must be a date/,
  ],
  ['a count of less than 0', 'platforms.github.data.followers', -1, /followers: must be 0 or more/],
  [
    'a count that is not an integer',
    'platforms.github.data.followers',
    1.5,
    /followers: must be an integer/,
  ],
  [
    'an unknown LeetCode difficulty',
    'platforms.leetcode.data.recent.0.difficulty',
    'easy',
    /difficulty: must be one of Easy, Medium, Hard/,
  ],
  [
    'null in a field that is not nullable',
    'platforms.leetcode.data.solved',
    null,
    /solved: must not be null/,
  ],
  ['a list in place of an object', 'platforms.github.data', [], /data: must be an object/],
  ['an object in place of a list', 'platforms.github.data.topRepos', {}, /must be an array/],
];

for (const [name, path, value, error] of WRONG_VALUES) {
  test(`${name} is an error`, () => {
    assert.match(problemsAfter(path, value).join(), error);
  });
}

test('null is correct in a nullable field', () => {
  assert.deepEqual(problemsAfter('platforms.leetcode.data.contest', null), []);
});
