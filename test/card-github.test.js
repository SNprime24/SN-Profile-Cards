import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { renderGithubCity } from '../src/cards/github/city.js';
import { renderGithubLanguages } from '../src/cards/github/languages.js';
import { lines, renderGithubRepo } from '../src/cards/github/repo.js';
import { FULL_WIDTH, HALF_WIDTH } from '../src/cards/utils/layout.js';
import { renderCards } from '../src/render.js';
import theme from '../src/themes/tokyonight.js';
import { svgProblems } from './helpers/svg-problems.js';

const fixture = () => JSON.parse(readFileSync(new URL('../fixtures/sample-stats.json', import.meta.url), 'utf8'));
const sample = () => fixture().platforms.github;
// The sample entry, with a change to its data.
const sampleWith = (change) => {
  const entry = sample();
  change(entry.data);
  return entry;
};
const count = (svg, pattern) => svg.match(pattern)?.length ?? 0;
const repo = (values) => ({ name: 'sample-repo', description: 'A sample repo.', stars: 3, forks: 2, language: 'Go', languageColor: '#00ADD8', ...values });

test('the sample user gives valid city cards', () => {
  for (const width of [HALF_WIDTH, FULL_WIDTH]) {
    const svg = renderGithubCity(sample(), theme, { width });
    assert.deepEqual(svgProblems(svg), []);
    assert.match(svg, /aria-label="GitHub: 894 contributions in the last year, current streak 5 days"/);
    assert.ok(svg.length < 150_000, `the card has ${svg.length} characters`);
  }
});

test('the city has one building for each week, and the flag is on the busiest week', () => {
  const { calendar } = sample().data.contributions;
  const weeks = [];
  for (let i = 0; i < calendar.length; i += 7) weeks.push(calendar.slice(i, i + 7).reduce((sum, day) => sum + day.count, 0));
  for (const width of [HALF_WIDTH, FULL_WIDTH]) {
    const svg = renderGithubCity(sample(), theme, { width });
    assert.equal(count(svg, /height="1\.4" fill="#4a5aa8"/g), weeks.length);
    assert.match(svg, new RegExp(`>Best week: ${Math.max(...weeks)}</text>`));
  }
});

test('the moon shows the current streak, and the facts show the longest streak', () => {
  const svg = renderGithubCity(sample(), theme);
  assert.match(svg, />5<\/text>.*>day streak<\/text>/);
  assert.match(svg, />15 days<\/text>.*>from 6 Feb 2026<\/text>/);
});

test('the sky has fireworks and shooting stars, and the shooting stars move in different directions', () => {
  for (const [width, fireworks, meteors] of [[HALF_WIDTH, 4, 2], [FULL_WIDTH, 7, 3]]) {
    const svg = renderGithubCity(sample(), theme, { width });
    assert.equal(count(svg, /class="firework"/g), fireworks);
    assert.equal(count(svg, /class="meteor"/g), meteors);
    // One shooting star moves to the left.
    assert.equal(count(svg, /scale\(-1 1\)[^"]*"><path class="meteor"/g), 1);
  }
});

test('a user with no contributions gets a valid city card with no flag', () => {
  const entry = sampleWith((data) => {
    data.contributions.total = 0;
    data.contributions.calendar = data.contributions.calendar.map((day) => ({ ...day, count: 0 }));
    data.contributions.currentStreak = { length: 0, start: null, end: null };
    data.contributions.longestStreak = { length: 0, start: null, end: null };
  });
  for (const width of [HALF_WIDTH, FULL_WIDTH]) {
    const svg = renderGithubCity(entry, theme, { width });
    assert.deepEqual(svgProblems(svg), []);
    assert.doesNotMatch(svg, /Best week/);
    assert.match(svg, /no streak yet/);
  }
});

test('the languages card leaves out notebooks and shares the rest again', () => {
  const entry = sampleWith((data) => {
    data.languages = [
      { name: 'Jupyter Notebook', color: '#DA5B0B', percent: 50 },
      { name: 'JavaScript', color: '#f1e05a', percent: 30 },
      { name: 'Python', color: '#3572A5', percent: 20 },
    ];
  });
  const svg = renderGithubLanguages(entry, theme);
  assert.deepEqual(svgProblems(svg), []);
  assert.doesNotMatch(svg, /Jupyter/);
  assert.match(svg, /aria-label="GitHub languages: JavaScript 60\.0%, Python 40\.0%"/);
});

test('the languages card shows 4 languages at half width and 6 at full width', () => {
  const entry = sampleWith((data) => {
    data.languages = Array.from({ length: 8 }, (_, i) => ({ name: `Language ${i + 1}`, color: null, percent: 12.5 }));
  });
  for (const [width, shown] of [[HALF_WIDTH, 4], [FULL_WIDTH, 6]]) {
    const svg = renderGithubLanguages(entry, theme, { width });
    assert.deepEqual(svgProblems(svg), []);
    assert.equal(count(svg, /r="8\.5"/g), shown);
  }
});

test('a user with no languages gets a valid languages card', () => {
  const svg = renderGithubLanguages(sampleWith((data) => { data.languages = []; }), theme);
  assert.deepEqual(svgProblems(svg), []);
  assert.match(svg, /No public code yet/);
});

test('a long description gets 2 lines that end with …', () => {
  assert.deepEqual(lines('A short one.', 25, 2), ['A short one.']);
  assert.deepEqual(lines('One two three four five six seven eight nine ten eleven', 20, 2), ['One two three four', 'five six seven eigh…']);
});

test('a repo card shows the forks only when there are some', () => {
  assert.match(renderGithubRepo(repo({ forks: 2 }), theme), />2 forks</);
  assert.match(renderGithubRepo(repo({ forks: 1 }), theme), />1 fork</);
  assert.doesNotMatch(renderGithubRepo(repo({ forks: 0 }), theme), /fork/);
});

test('a repo with no stars has no star lantern', () => {
  assert.match(renderGithubRepo(repo({ stars: 3 }), theme), /class="lantern"/);
  assert.doesNotMatch(renderGithubRepo(repo({ stars: 0 }), theme), /class="lantern"/);
});

test('a repo with no description, no language and a long name gets a valid card', () => {
  const svg = renderGithubRepo(repo({ name: 'a-very-long-repository-name-for-the-sign', description: null, language: null, languageColor: null }), theme);
  assert.deepEqual(svgProblems(svg), []);
  assert.match(svg, />No description</);
  const size = Number(svg.match(/font-size="(\d+)"[^>]*>a-very-long/)[1]);
  assert.ok(size < 23, `the name has a size of ${size}`);
});

test('a repo name and description cannot add SVG code', () => {
  const svg = renderGithubRepo(repo({ name: '<script>', description: '"&<b>' }), theme);
  assert.deepEqual(svgProblems(svg), []);
  assert.match(svg, /&lt;script&gt;/);
  assert.match(svg, /&quot;&amp;&lt;b&gt;/);
});

test('the renderer makes one repo card for each top repo', () => {
  const names = Object.keys(renderCards(fixture(), theme)).filter((name) => name.startsWith('github'));
  assert.deepEqual(names, [
    'github.svg', 'github-full.svg', 'github-languages.svg', 'github-languages-full.svg',
    'github-repo-1.svg', 'github-repo-2.svg', 'github-repo-3.svg', 'github-repo-4.svg',
  ]);
});
