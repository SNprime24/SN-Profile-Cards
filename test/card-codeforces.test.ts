// Tests the Codeforces card, and that the files in docs/ are up to date.

import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';

import { player, SAMPLE_PLAYERS } from '../fixtures/codeforces-players.ts';
import { renderCodeforces } from '../src/cards/codeforces/index.ts';
import { rankOf, RANKS } from '../src/cards/codeforces/ranks.ts';
import { summarize } from '../src/cards/codeforces/summary.ts';
import { createPlacer, FULL_WIDTH, HALF_WIDTH } from '../src/cards/utils/index.ts';
import { itemAt, type PlatformData } from '../src/shared/index.ts';
import { buildGallery, buildSampleCards } from '../tools/gallery.ts';
import { readText, theme } from './helpers/samples.ts';
import { svgProblems } from './helpers/svg-problems.ts';

type CodeforcesData = PlatformData<'codeforces'>;

const render = (data: CodeforcesData, width = HALF_WIDTH, username = 'sample-user') =>
  renderCodeforces({ username, data }, theme, { width });

const contest = (rating: number, place = 100) => ({
  contestId: 1,
  name: 'Sample Round',
  date: '2026-01-10',
  rating,
  place,
});

test('the cards in docs/cards are up to date', () => {
  const files = buildSampleCards();
  const folder = new URL('../docs/cards', import.meta.url);
  const inFolder = readdirSync(folder).map((name) => `docs/cards/${name}`);
  // Each card has a file in docs/cards, and each file there is a card.
  assert.deepEqual(Object.keys(files).sort(), inFolder.sort(), 'Run: npm run samples');
  for (const [path, svg] of Object.entries(files)) {
    const message = `${path} changed. Look at the new card, then run: npm run samples`;
    assert.ok(svg === readText(path), message);
  }
});

test('the gallery in docs/gallery is up to date', () => {
  const files = Object.entries(buildGallery());
  assert.equal(files.length, RANKS.length + 1);
  for (const [path, content] of files) {
    const message = `${path} changed. Look at the new gallery, then run: npm run samples`;
    assert.ok(content === readText(path), message);
  }
});

test('there is a sample player for each rank', () => {
  assert.deepEqual(
    SAMPLE_PLAYERS.map(({ rank }) => rank),
    RANKS.map(({ name }) => name),
  );
});

for (const { rank, data } of SAMPLE_PLAYERS) {
  for (const width of [HALF_WIDTH, FULL_WIDTH]) {
    test(`${rank} gives a valid card with a width of ${width}`, () => {
      const svg = render(data, width);
      assert.deepEqual(svgProblems(svg), []);
      assert.match(svg, new RegExp(`aria-label="Codeforces: rating [\\d,]+, ${rank}, `));
      assert.ok(svg.length < 100_000, `the card has ${svg.length} characters`);
    });
  }
}

test('the ranks start at the Codeforces limits', () => {
  const limits: [number, string][] = [
    [-50, 'Newbie'],
    [1199, 'Newbie'],
    [1200, 'Pupil'],
    [1399, 'Pupil'],
    [1400, 'Specialist'],
    [1600, 'Expert'],
    [1900, 'Candidate Master'],
    [2100, 'Master'],
    [2300, 'International Master'],
    [2400, 'Grandmaster'],
    [2600, 'International Grandmaster'],
    [3000, 'Legendary Grandmaster'],
    [3999, 'Legendary Grandmaster'],
    [4000, 'tourist'],
  ];
  for (const [rating, name] of limits) {
    assert.equal(rankOf(rating).name, name, `rating ${rating}`);
  }
});

const EASY_ONLY = { total: 3, byDifficulty: [{ difficulty: 800, count: 3 }] };
const NO_DIFFICULTY = { total: 4, byDifficulty: [] };
const SPECIAL_PLAYERS: readonly (readonly [string, CodeforcesData, RegExp])[] = [
  ['no contests', player([]), /Unrated/],
  ['no contests, but solved problems', player([], EASY_ONLY), /Problems solved by difficulty/],
  ['1 contest', player([contest(1450)]), /Specialist/],
  ['1 contest at the top rank', player([contest(4000, 1)]), /tourist/],
  ['a rating less than 0', player([contest(20), contest(-35)]), />−35</],
  [
    'the same rating in all contests',
    player([contest(1500), contest(1500), contest(1500)]),
    /Specialist/,
  ],
  [
    'the highest rating at the start',
    player([contest(2450), contest(1900), contest(1300)]),
    /Highest 2,450/,
  ],
  [
    'solved problems with no difficulty',
    player([contest(900)], NO_DIFFICULTY),
    /no rated problems yet/,
  ],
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

test('the card shows the next rank and the missing points', () => {
  const data = player([contest(1300), contest(1525)]);
  assert.match(render(data), />\+75 to Expert</);
  assert.match(render(data, FULL_WIDTH), />75 points to Expert</);
});

test('the top rank has no next rank', () => {
  assert.doesNotMatch(render(itemAt(SAMPLE_PLAYERS, -1).data, FULL_WIDTH), /points to/);
});

test('a username cannot add SVG code', () => {
  const svg = render(player([contest(1300)]), HALF_WIDTH, '<script>"&');
  assert.deepEqual(svgProblems(svg), []);
  assert.match(svg, /&lt;script&gt;&quot;&amp;/);
});

test('the facts come from the history', () => {
  const history = [contest(900, 50), contest(1450, 1), contest(1400, 1), contest(1410, 30)];
  const facts = summarize(player(history));
  assert.ok(facts.rated);
  assert.equal(facts.highest, 1450);
  assert.equal(facts.highestIndex, 1);
  assert.equal(facts.best.place, 1);
  assert.equal(facts.wins, 2);
  assert.equal(facts.lastGain, 10);
  assert.equal(facts.gains, 2);
});

test('the placer uses the first free place and keeps the ridge clear when it can', () => {
  const placer = createPlacer(400, [
    [0, 100],
    [400, 100],
  ]);
  placer.reserve({ x: 0, y: 0, width: 100, height: 50 });
  // The first place is taken, the second is on the ridge, and the third is outside the card.
  const box = placer.place(80, 20, [
    [10, 10],
    [150, 90],
    [350, 10],
    [150, 40],
  ]);
  assert.deepEqual([box?.x, box?.y], [150, 40]);
  // Now only the place on the ridge is left.
  const onRidge = placer.place(80, 20, [
    [160, 45],
    [150, 90],
  ]);
  assert.equal(onRidge?.y, 90);
  assert.equal(placer.place(80, 20, [[150, 92]]), null);
});
