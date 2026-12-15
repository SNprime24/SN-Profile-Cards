import assert from 'node:assert/strict';
import { test } from 'node:test';

import { SAMPLE_PLAYERS, UNRATED } from '../fixtures/codechef-players.js';
import { renderCodechef, STARS, starsOf } from '../src/cards/codechef/index.js';
import { FULL_WIDTH, HALF_WIDTH } from '../src/cards/codeforces/index.js';
import { validateStats } from '../src/schema.js';
import theme from '../src/themes/tokyonight.js';
import { svgProblems } from './helpers/svg-problems.js';

const render = (data, width = HALF_WIDTH, username = 'sample_user') => renderCodechef({ username, data }, theme, { width });
const contest = (rating, place = 900, date = '2026-01-10') => ({ code: 'S1', name: 'Sample Starters 1 (Rated)', date, rating, place });
const player = (history, stars) => ({ ...UNRATED, rating: history.at(-1)?.rating ?? null, highestRating: history.length ? Math.max(...history.map((c) => c.rating)) : null, stars, contests: history.length, history });
const numbers = (svg, pattern) => [...svg.matchAll(pattern)].map((m) => m.slice(1).map(Number));

test('the sample players agree with the schema', () => {
  for (const { data } of [...SAMPLE_PLAYERS, { data: UNRATED }]) {
    const stats = { schemaVersion: 1, generatedAt: '2026-12-15T12:00:00Z', platforms: { codechef: { username: 'sample_user', fetchedAt: '2026-12-15T12:00:00Z', stale: false, data } } };
    assert.deepEqual(validateStats(stats), []);
  }
});

test('the stars start at the CodeChef limits', () => {
  const limits = [[-20, 1], [1399, 1], [1400, 2], [1600, 3], [1800, 4], [2000, 5], [2199, 5], [2200, 6], [2499, 6], [2500, 7], [3500, 7]];
  for (const [rating, stars] of limits) assert.equal(starsOf(rating).stars, stars, `rating ${rating}`);
});

for (const { stars, data } of SAMPLE_PLAYERS) {
  for (const width of [HALF_WIDTH, FULL_WIDTH]) {
    test(`a ${stars} star player gives a valid card with a width of ${width}`, () => {
      const svg = render(data, width);
      assert.deepEqual(svgProblems(svg), []);
      assert.match(svg, new RegExp(`aria-label="CodeChef: rating [\\d,]+, ${stars} stars, `));
      // One lit lantern for each star.
      assert.equal(svg.match(/fill="#fff8e0"/g)?.length ?? 0, stars);
      assert.ok(svg.length < 120_000, `the card has ${svg.length} characters`);
    });
  }
}

test('each card shows the bands from 1 to 5 stars', () => {
  for (const data of [UNRATED, SAMPLE_PLAYERS[0].data, SAMPLE_PLAYERS[2].data]) {
    for (const stars of [1, 2, 3, 4, 5]) assert.match(render(data), new RegExp(`>${stars} ★</text>`), `${stars} ★ is missing`);
  }
  assert.match(render(SAMPLE_PLAYERS[6].data), />7 ★<\/text>/);
});

test('each card has fireworks, and more stars give more fireworks', () => {
  const count = (svg) => svg.match(/class="firework"/g)?.length ?? 0;
  assert.equal(count(render(UNRATED)), 6);
  assert.equal(count(render(SAMPLE_PLAYERS[0].data)), 7);
  assert.equal(count(render(SAMPLE_PLAYERS[6].data)), 13);
  assert.equal(count(render(SAMPLE_PLAYERS[6].data, FULL_WIDTH)), 16);
});

test('each stall is lower than the bulbs above it', () => {
  for (const { data } of SAMPLE_PLAYERS) {
    for (const width of [HALF_WIDTH, FULL_WIDTH]) {
      const svg = render(data, width);
      const bulbs = numbers(svg, /<circle(?: class="bulb" style="[^"]*")? cx="([\d.]+)" cy="([\d.]+)" r="(?:3\.4|5\.5)"/g);
      const stalls = numbers(svg, /<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="[\d.]+" fill="#2a1c2e"/g);
      assert.ok(stalls.length >= 3, 'the street has stalls');
      for (const [x, y, stallWidth] of stalls) {
        const above = bulbs.filter(([bx]) => bx >= x - 4 && bx <= x + stallWidth + 4).map(([, by]) => by);
        // The stall body starts 6 below its roof, and the roof is at least 14 below the bulbs.
        if (above.length > 0) assert.ok(y >= Math.max(...above) + 20, `a stall at x ${x} is too high: ${y}`);
      }
    }
  }
});

test('a user with no contests has dark lanterns and no bulbs', () => {
  const svg = render(UNRATED);
  assert.deepEqual(svgProblems(svg), []);
  assert.match(svg, /Unrated/);
  assert.doesNotMatch(svg, /fill="#fff8e0"/);
  assert.doesNotMatch(svg, /r="3\.4"/);
});

for (const [name, data, expected] of [
  ['1 contest', player([contest(1420)], 2), /180 (points )?to 3 ★/],
  ['a rating less than 0', player([contest(900), contest(-15)], 1), />−15</],
  ['the highest rating at the start', player([contest(2300), contest(1700)], 3), /Highest 2,300/],
  ['no division and no ranks', { ...player([contest(1500)], 2), division: null, globalRank: null, countryRank: null }, /Global rank/],
]) {
  test(`a user with ${name} gets a valid card`, () => {
    for (const width of [HALF_WIDTH, FULL_WIDTH]) {
      const svg = render(data, width);
      assert.deepEqual(svgProblems(svg), []);
      assert.match(svg, expected);
    }
  });
}

test('the next star shows the missing points', () => {
  const data = player([contest(1300), contest(1685)], 3);
  assert.match(render(data), />\+115 to 4 ★</);
  assert.match(render(data, FULL_WIDTH), />115 points to 4 ★</);
  assert.doesNotMatch(render(SAMPLE_PLAYERS[6].data), /to 8 ★|points to/);
});

test('a username cannot add SVG code', () => {
  const svg = render(player([contest(1500)], 2), HALF_WIDTH, '<script>"&');
  assert.deepEqual(svgProblems(svg), []);
  assert.match(svg, /&lt;script&gt;&quot;&amp;/);
});

test('there is one sample player for each star level', () => {
  assert.deepEqual(SAMPLE_PLAYERS.map((p) => p.stars), STARS.map((s) => s.stars));
});
