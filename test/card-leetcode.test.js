import assert from 'node:assert/strict';
import { test } from 'node:test';

import { CONTEST_PLAYERS, NEW_PLAYER, samplePlayer, STAGE_PLAYERS } from '../fixtures/leetcode-players.js';
import { renderLeetcodeContest, SHOWN } from '../src/cards/leetcode/Contest/index.js';
import { fitTitle, renderLeetcode, STAGES, stageOf } from '../src/cards/leetcode/Problems/index.js';
import { FULL_WIDTH, HALF_WIDTH } from '../src/cards/utils/layout.js';
import { validateStats } from '../src/schema.js';
import theme from '../src/themes/tokyonight.js';
import { svgProblems } from './helpers/svg-problems.js';

const problems = (data, width = HALF_WIDTH, username = 'sample-user') => renderLeetcode({ username, data }, theme, { width });
const contest = (data, width = HALF_WIDTH, username = 'sample-user') => renderLeetcodeContest({ username, data }, theme, { width });
const count = (svg, pattern) => svg.match(pattern)?.length ?? 0;
const ALL_PLAYERS = [...STAGE_PLAYERS, NEW_PLAYER, ...Object.values(CONTEST_PLAYERS)];

test('the sample players agree with the schema', () => {
  for (const data of ALL_PLAYERS) {
    const stats = { schemaVersion: 1, generatedAt: '2026-12-15T12:00:00Z', platforms: { leetcode: { username: 'sample-user', fetchedAt: '2026-12-15T12:00:00Z', stale: false, data } } };
    assert.deepEqual(validateStats(stats), []);
  }
});

test('the stages start at 0, 50, 200, 500 and 1,000 solved', () => {
  const limits = [[0, 0], [49, 0], [50, 1], [199, 1], [200, 2], [499, 2], [500, 3], [999, 3], [1000, 4], [3500, 4]];
  for (const [solved, stage] of limits) assert.equal(stageOf(solved), stage, `${solved} solved`);
  STAGE_PLAYERS.forEach((data, stage) => assert.equal(stageOf(data.solved.all), stage));
});

for (const data of ALL_PLAYERS) {
  for (const width of [HALF_WIDTH, FULL_WIDTH]) {
    test(`a player with ${data.solved.all} solved and ${data.history.length} contests gives valid cards with a width of ${width}`, () => {
      for (const svg of [problems(data, width), contest(data, width)]) {
        assert.deepEqual(svgProblems(svg), []);
        assert.ok(svg.length < 120_000, `the card has ${svg.length} characters`);
      }
      assert.match(problems(data, width), new RegExp(`${STAGES[stageOf(data.solved.all)].name} · stage ${stageOf(data.solved.all) + 1} of 5`));
    });
  }
}

test('the share of each leaf colour is the share of each difficulty', () => {
  const svg = problems(samplePlayer({ easy: 300, medium: 200, hard: 100 }));
  const pads = (color) => count(svg, new RegExp(`fill="${color}" opacity="\\.92"`, 'g'));
  const [easy, medium, hard] = [pads('#00b8a3'), pads('#ffc01e'), pads('#ef4743')];
  assert.equal(easy + medium + hard, 128);
  assert.ok(Math.abs(easy - 64) <= 1 && Math.abs(medium - 43) <= 1 && Math.abs(hard - 21) <= 1, `${easy}, ${medium}, ${hard}`);
});

test('1 solved Hard problem still gets 1 red leaf', () => {
  assert.equal(count(problems(STAGE_PLAYERS[0]), /fill="#ef4743" opacity="\.92"/g), 1);
});

test('the recently solved list shows at full width only, with 5 problems at most', () => {
  const many = Array.from({ length: 7 }, (_, i) => ({ title: `Problem ${i}`, slug: `problem-${i}`, difficulty: 'Easy', date: '2026-12-01T10:00:00Z' }));
  const svg = problems(samplePlayer({ easy: 200, medium: 100, hard: 20, recent: many }), FULL_WIDTH);
  assert.match(svg, />Recently solved</);
  assert.equal(count(svg, />Problem \d</g), 5);
  assert.match(svg, />1 Dec</);
  assert.doesNotMatch(problems(STAGE_PLAYERS[3]), /Recently solved/);
});

test('a long title is cut, and an empty list says so', () => {
  const long = samplePlayer({ easy: 10, medium: 0, hard: 0, recent: [{ title: 'Longest Substring Without Repeating Characters', slug: 'x', difficulty: 'Medium', date: '2026-12-01T10:00:00Z' }] });
  assert.match(problems(long, FULL_WIDTH), />Longest Substring Without Re…</);
  // Wide letters take more space, so the cut comes earlier.
  assert.equal(fitTitle('Maximum Number of Non-overlapping Palindrome Substrings'), 'Maximum Number of Non-over…');
  assert.equal(fitTitle('Two Sum'), 'Two Sum');
  assert.match(problems(NEW_PLAYER, FULL_WIDTH), />No problems solved yet</);
});

test('a player with no contests gets the Unrated card with no stalks and no fireflies', () => {
  const svg = contest(NEW_PLAYER);
  assert.match(svg, /Unrated/);
  assert.match(svg, /Your first contest plants the first stalk/);
  assert.equal(count(svg, /class="shake"/g), 0);
  assert.equal(count(svg, /class="fly"/g), 0);
});

test('each contest is one stalk, with one gold stalk and one ring', () => {
  const svg = contest(CONTEST_PLAYERS.first);
  assert.equal(count(svg, /class="shake"/g), 3);
  assert.equal(count(svg, /fill="#c9a23a"/g), 1);
  assert.equal(count(svg, /stroke="#fff" stroke-width="1\.6"/g), 1);
  assert.equal(count(svg, /class="fly"/g), 3);
  assert.match(svg, />Top 61\.3%</);
});

test(`the grove shows the last ${SHOWN} contests, and the facts count all of them`, () => {
  const svg = contest(CONTEST_PLAYERS.guardian);
  assert.equal(count(svg, /class="shake"/g), SHOWN);
  assert.equal(count(svg, /class="fly"/g), 40);
  assert.match(svg, />110</);
  assert.match(svg, />last 40 shown</);
});

test('the contest badge shows next to the top %', () => {
  assert.match(contest(CONTEST_PLAYERS.knight), />Knight</);
  assert.match(contest(CONTEST_PLAYERS.guardian), />Top 0\.82%<[\s\S]*>Guardian</);
  assert.doesNotMatch(contest(CONTEST_PLAYERS.first), /Knight|Guardian/);
});

test('a username cannot add SVG code', () => {
  for (const svg of [problems(STAGE_PLAYERS[2], FULL_WIDTH, '<script>"&'), contest(CONTEST_PLAYERS.first, HALF_WIDTH, '<script>"&')]) {
    assert.deepEqual(svgProblems(svg), []);
    assert.match(svg, /&lt;script&gt;&quot;&amp;/);
  }
});
