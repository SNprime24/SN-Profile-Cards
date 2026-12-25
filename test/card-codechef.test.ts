// Tests the CodeChef card.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { SAMPLE_PLAYERS, UNRATED } from '../fixtures/codechef-players.ts';
import { renderCodechef } from '../src/cards/codechef/index.ts';
import { STARS, starsOf } from '../src/cards/codechef/stars.ts';
import { FULL_WIDTH, HALF_WIDTH } from '../src/cards/utils/index.ts';
import { itemAt, type PlatformData } from '../src/shared/index.ts';
import { validateStats } from '../src/shared/schema.ts';
import { countOf, statsWith, theme } from './helpers/samples.ts';
import { svgProblems } from './helpers/svg-problems.ts';

type CodechefData = PlatformData<'codechef'>;

// The colour of the star on a lantern that is lit.
const LIT_STAR = /fill="#fff8e0"/g;
const BULB =
  /<circle(?: class="bulb" style="[^"]*")? cx="([\d.]+)" cy="([\d.]+)" r="(?:3\.4|5\.5)"/g;
const STALL = /<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="[\d.]+" fill="#2a1c2e"/g;

const render = (data: CodechefData, width = HALF_WIDTH, username = 'sample_user') =>
  renderCodechef({ username, data }, theme, { width });

const sampleOf = (stars: number): CodechefData => itemAt(SAMPLE_PLAYERS, stars - 1).data;

const contest = (rating: number) => ({
  code: 'S1',
  name: 'Sample Starters 1 (Rated)',
  date: '2026-01-10',
  rating,
  place: 900,
});

const player = (ratings: readonly number[], stars: number): CodechefData => ({
  ...UNRATED,
  rating: itemAt(ratings, -1),
  highestRating: Math.max(...ratings),
  stars,
  contests: ratings.length,
  history: ratings.map(contest),
});

// The numbers in the groups of each match.
const numbersIn = (svg: string, pattern: RegExp): number[][] =>
  [...svg.matchAll(pattern)].map((match) => match.slice(1).map(Number));

test('the sample players agree with the schema', () => {
  for (const data of [...SAMPLE_PLAYERS.map((sample) => sample.data), UNRATED]) {
    assert.deepEqual(validateStats(statsWith('codechef', data)), []);
  }
});

test('the stars start at the CodeChef limits', () => {
  const limits: [number, number][] = [
    [-20, 1],
    [1399, 1],
    [1400, 2],
    [1600, 3],
    [1800, 4],
    [2000, 5],
    [2199, 5],
    [2200, 6],
    [2499, 6],
    [2500, 7],
    [3500, 7],
  ];
  for (const [rating, stars] of limits) {
    assert.equal(starsOf(rating).stars, stars, `rating ${rating}`);
  }
});

for (const { stars, data } of SAMPLE_PLAYERS) {
  for (const width of [HALF_WIDTH, FULL_WIDTH]) {
    test(`a ${stars} star player gives a valid card with a width of ${width}`, () => {
      const svg = render(data, width);
      assert.deepEqual(svgProblems(svg), []);
      assert.match(svg, new RegExp(`aria-label="CodeChef: rating [\\d,]+, ${stars} stars, `));
      // One lit lantern for each star.
      assert.equal(countOf(svg, LIT_STAR), stars);
      assert.ok(svg.length < 120_000, `the card has ${svg.length} characters`);
    });
  }
}

test('each card shows the bands from 1 to 5 stars', () => {
  for (const data of [UNRATED, sampleOf(1), sampleOf(3)]) {
    for (const stars of [1, 2, 3, 4, 5]) {
      assert.match(render(data), new RegExp(`>${stars} ★</text>`), `${stars} ★ is missing`);
    }
  }
  assert.match(render(sampleOf(7)), />7 ★<\/text>/);
});

test('each card has fireworks, and more stars give more fireworks', () => {
  const fireworksIn = (svg: string) => countOf(svg, /class="firework"/g);
  assert.equal(fireworksIn(render(UNRATED)), 6);
  assert.equal(fireworksIn(render(sampleOf(1))), 7);
  assert.equal(fireworksIn(render(sampleOf(7))), 13);
  assert.equal(fireworksIn(render(sampleOf(7), FULL_WIDTH)), 16);
});

test('each stall is lower than the bulbs above it', () => {
  for (const { data } of SAMPLE_PLAYERS) {
    for (const width of [HALF_WIDTH, FULL_WIDTH]) {
      const svg = render(data, width);
      const bulbs = numbersIn(svg, BULB);
      const stalls = numbersIn(svg, STALL);
      assert.ok(stalls.length >= 3, 'the street has stalls');
      for (const [x = 0, y = 0, stallWidth = 0] of stalls) {
        const above = bulbs
          .filter(([bulbX = 0]) => bulbX >= x - 4 && bulbX <= x + stallWidth + 4)
          .map(([, bulbY = 0]) => bulbY);
        // The stall body starts 6 below its roof, and the roof is at least 14 below the bulbs.
        const highest = Math.max(...above) + 20;
        assert.ok(y >= highest, `a stall at x ${x} is too high: ${y}`);
      }
    }
  }
});

test('a user with no contests has dark lanterns and no bulbs', () => {
  const svg = render(UNRATED);
  assert.deepEqual(svgProblems(svg), []);
  assert.match(svg, /Unrated/);
  assert.equal(countOf(svg, LIT_STAR), 0);
  assert.doesNotMatch(svg, /r="3\.4"/);
});

const NO_RANKS = { division: null, globalRank: null, countryRank: null };
const SPECIAL_PLAYERS: readonly (readonly [string, CodechefData, RegExp])[] = [
  ['1 contest', player([1420], 2), /180 (points )?to 3 ★/],
  ['a rating less than 0', player([900, -15], 1), />−15</],
  ['the highest rating at the start', player([2300, 1700], 3), /Highest 2,300/],
  ['no division and no ranks', { ...player([1500], 2), ...NO_RANKS }, /Global rank/],
];

for (const [name, data, expected] of SPECIAL_PLAYERS) {
  test(`a user with ${name} gets a valid card`, () => {
    for (const width of [HALF_WIDTH, FULL_WIDTH]) {
      const svg = render(data, width);
      assert.deepEqual(svgProblems(svg), []);
      assert.match(svg, expected);
    }
  });
}

test('the next star shows the missing points', () => {
  const data = player([1300, 1685], 3);
  assert.match(render(data), />\+115 to 4 ★</);
  assert.match(render(data, FULL_WIDTH), />115 points to 4 ★</);
  assert.doesNotMatch(render(sampleOf(7)), /to 8 ★|points to/);
});

test('a username cannot add SVG code', () => {
  const svg = render(player([1500], 2), HALF_WIDTH, '<script>"&');
  assert.deepEqual(svgProblems(svg), []);
  assert.match(svg, /&lt;script&gt;&quot;&amp;/);
});

test('there is one sample player for each star level', () => {
  assert.deepEqual(
    SAMPLE_PLAYERS.map(({ stars }) => stars),
    STARS.map(({ stars }) => stars),
  );
});
