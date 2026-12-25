// Tests the GitHub cards: the city, the languages and the repos.

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { renderGithubCity, renderGithubLanguages } from '../src/cards/github/index.ts';
import { lines, renderGithubRepo } from '../src/cards/github/Repo/repo.ts';
import { FULL_WIDTH, HALF_WIDTH } from '../src/cards/utils/index.ts';
import { renderCards } from '../src/render.ts';
import {
  cardSettings,
  parseConfig,
  type PlatformData,
  type PlatformEntry,
  sumOf,
  type View,
  VIEWS,
} from '../src/shared/index.ts';
import { countOf, sampleEntry, sampleStats, theme } from './helpers/samples.ts';
import { svgProblems } from './helpers/svg-problems.ts';

type GithubData = PlatformData<'github'>;
type Repo = GithubData['topRepos'][number];

const NO_STREAK = { length: 0, start: null, end: null };
// The top edge of a building.
const BUILDING = /height="1\.4" fill="#4a5aa8"/g;
const STREET_NAME = /y="426" font-size="12" fill="[^"]+" (?:text-anchor="middle")?\s*>([^<]+)</g;

const sample = (): PlatformEntry<'github'> => sampleEntry('github');

// The sample entry, with a change to its data.
function sampleWith(change: (data: GithubData) => void): PlatformEntry<'github'> {
  const entry = sample();
  change(entry.data);
  return entry;
}

const renderView = (view: View, entry = sample()): string =>
  renderGithubCity(entry, theme, { views: [view] });

// The texts of the labels under the street, in order.
const streetNames = (svg: string) => [...svg.matchAll(STREET_NAME)].map((match) => match[1]);

const renderRepo = (values: Partial<Repo>): string => {
  const repo = {
    name: 'sample-repo',
    description: 'A sample repo.',
    stars: 3,
    forks: 2,
    language: 'Go',
    languageColor: '#00ADD8',
  };
  return renderGithubRepo({ ...repo, ...values }, theme);
};

test('the sample user gives valid city cards', () => {
  const label = 'GitHub: 894 contributions in the last year, current streak 5 days';
  for (const width of [HALF_WIDTH, FULL_WIDTH]) {
    const svg = renderGithubCity(sample(), theme, { width });
    assert.deepEqual(svgProblems(svg), []);
    assert.ok(svg.includes(`aria-label="${label}"`));
    assert.ok(svg.length < 150_000, `the card has ${svg.length} characters`);
  }
});

test('the city has one building for each week, and the flag is on the busiest week', () => {
  const { calendar } = sample().data.contributions;
  const weeks: number[] = [];
  for (let i = 0; i < calendar.length; i += 7) {
    weeks.push(sumOf(calendar.slice(i, i + 7), (day) => day.count));
  }
  for (const width of [HALF_WIDTH, FULL_WIDTH]) {
    const svg = renderGithubCity(sample(), theme, { width });
    assert.equal(countOf(svg, BUILDING), weeks.length);
    assert.match(svg, new RegExp(`>Best week: ${Math.max(...weeks)}</text>`));
  }
});

test('the moon shows the current streak, and the facts show the longest streak', () => {
  const svg = renderGithubCity(sample(), theme);
  assert.match(svg, />5<\/text>.*>day streak<\/text>/);
  assert.match(svg, />15 days<\/text>.*>from 6 Feb 2026<\/text>/);
});

for (const { width, fireworks, meteors } of [
  { width: HALF_WIDTH, fireworks: 4, meteors: 2 },
  { width: FULL_WIDTH, fireworks: 7, meteors: 3 },
]) {
  test(`the sky has fireworks and shooting stars with a width of ${width}`, () => {
    const svg = renderGithubCity(sample(), theme, { width });
    assert.equal(countOf(svg, /class="firework"/g), fireworks);
    assert.equal(countOf(svg, /class="meteor"/g), meteors);
    // The shooting stars move in different directions: one moves to the left.
    assert.equal(countOf(svg, /scale\(-1 1\)[^"]*"><path class="meteor"/g), 1);
  });
}

test('a user with no contributions gets a valid city card with no flag', () => {
  const entry = sampleWith(({ contributions }) => {
    contributions.total = 0;
    contributions.calendar = contributions.calendar.map((day) => ({ ...day, count: 0 }));
    contributions.currentStreak = NO_STREAK;
    contributions.longestStreak = NO_STREAK;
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
    data.languages = Array.from({ length: 8 }, (_, i) => ({
      name: `Language ${i + 1}`,
      color: null,
      percent: 12.5,
    }));
  });
  for (const { width, shown } of [
    { width: HALF_WIDTH, shown: 4 },
    { width: FULL_WIDTH, shown: 6 },
  ]) {
    const svg = renderGithubLanguages(entry, theme, { width });
    assert.deepEqual(svgProblems(svg), []);
    assert.equal(countOf(svg, /r="8\.5"/g), shown);
  }
});

test('a user with no languages gets a valid languages card', () => {
  const entry = sampleWith((data) => {
    data.languages = [];
  });
  const svg = renderGithubLanguages(entry, theme);
  assert.deepEqual(svgProblems(svg), []);
  assert.match(svg, /No public code yet/);
});

test('a long description gets 2 lines that end with …', () => {
  assert.deepEqual(lines('A short one.', 25, 2), ['A short one.']);
  assert.deepEqual(lines('One two three four five six seven eight nine ten eleven', 20, 2), [
    'One two three four',
    'five six seven eigh…',
  ]);
});

test('a repo card shows the forks only when there are some', () => {
  assert.match(renderRepo({ forks: 2 }), />2 forks</);
  assert.match(renderRepo({ forks: 1 }), />1 fork</);
  assert.doesNotMatch(renderRepo({ forks: 0 }), /fork/);
});

test('a repo with no stars has no star lantern', () => {
  assert.match(renderRepo({ stars: 3 }), /class="lantern"/);
  assert.doesNotMatch(renderRepo({ stars: 0 }), /class="lantern"/);
});

test('a repo with no description, no language and a long name gets a valid card', () => {
  const name = 'a-very-long-repository-name-for-the-sign';
  const svg = renderRepo({ name, description: null, language: null, languageColor: null });
  assert.deepEqual(svgProblems(svg), []);
  assert.match(svg, />No description</);
  const size = Number(/font-size="(\d+)"[^>]*>a-very-long/.exec(svg)?.[1]);
  assert.ok(size < 23, `the name has a size of ${size}`);
});

test('a repo name and description cannot add SVG code', () => {
  const svg = renderRepo({ name: '<script>', description: '"&<b>' });
  assert.deepEqual(svgProblems(svg), []);
  assert.match(svg, /&lt;script&gt;/);
  assert.match(svg, /&quot;&amp;&lt;b&gt;/);
});

test('the renderer makes one card for each city view and one repo card for each top repo', () => {
  const files = Object.keys(renderCards(sampleStats(), theme));
  assert.deepEqual(
    files.filter((name) => name.startsWith('github')),
    [
      'github.svg',
      'github-full.svg',
      'github-days.svg',
      'github-days-full.svg',
      'github-weeks.svg',
      'github-weeks-full.svg',
      'github-months.svg',
      'github-months-full.svg',
      'github-years.svg',
      'github-years-full.svg',
      'github-languages.svg',
      'github-languages-full.svg',
      'github-repo-1.svg',
      'github-repo-2.svg',
      'github-repo-3.svg',
      'github-repo-4.svg',
    ],
  );
});

test('each city view gives valid cards with the total of its own days', () => {
  const { calendar } = sample().data.contributions;
  const lastDays = sumOf(calendar.slice(-30), (day) => day.count);
  const expected = {
    days: { total: lastDays, words: 'contributions in the last month', best: 'Best day' },
    weeks: { total: 894, words: 'contributions in the last year', best: 'Best week' },
    months: { total: 894, words: 'contributions in the last year', best: 'Best month' },
    years: { total: 3000, words: 'contributions since 2022', best: 'Best year' },
  };
  for (const view of VIEWS) {
    for (const width of [HALF_WIDTH, FULL_WIDTH]) {
      const svg = renderGithubCity(sample(), theme, { width, views: [view] });
      const { total, words, best } = expected[view];
      const label = `GitHub: ${total.toLocaleString('en-US')} ${words}, current streak 5 days`;
      assert.deepEqual(svgProblems(svg), [], view);
      assert.ok(svg.includes(`aria-label="${label}"`), view);
      assert.match(svg, new RegExp(`>${best}: `), view);
      assert.doesNotMatch(svg, /class="view"/, 'one view has no switch');
    }
  }
});

test('the city has one building for each of the last 30 days, each month and each year', () => {
  const buildings = (view: View) => countOf(renderView(view), BUILDING);
  const { calendar } = sample().data.contributions;
  const months = new Set(calendar.map((day) => day.date.slice(0, 7)));
  assert.equal(buildings('days'), 30);
  assert.equal(buildings('months'), months.size);
  assert.equal(buildings('years'), 5);
});

test('the days view shows each 5th date', () => {
  // The sample calendar ends on 11 December 2026.
  const names = streetNames(renderView('days'));
  assert.deepEqual(names, ['16 Nov', '21', '26', '1 Dec', '6', '11']);
});

test('the months view shows each month name one time', () => {
  const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov'.split(' ');
  assert.deepEqual(streetNames(renderView('months')), [...months, 'Dec']);
  // When the newest month has only a few days, the oldest month keeps the name.
  const short = sampleWith(({ contributions }) => {
    contributions.calendar = contributions.calendar.filter((day) => day.date <= '2026-12-05');
  });
  assert.deepEqual(streetNames(renderView('months', short)), ['Dec', ...months]);
});

test('the auto switch shows the views in turn, with tabs and the total of each view', () => {
  const views: View[] = ['weeks', 'months', 'years', 'days'];
  for (const width of [HALF_WIDTH, FULL_WIDTH]) {
    const svg = renderGithubCity(sample(), theme, { width, views });
    assert.deepEqual(svgProblems(svg), []);
    assert.ok(svg.length < 200_000, `the card has ${svg.length} characters`);
    assert.match(svg, /\.view\{animation:view 20s linear infinite\}/);
    for (const name of ['Weeks', 'Months', 'Years', 'Days']) {
      assert.match(svg, new RegExp(`>${name}</text>`));
    }
    for (const best of ['Best week', 'Best month', 'Best year', 'Best day']) {
      assert.match(svg, new RegExp(`>${best}: `));
    }
    assert.match(svg, />contributions since 2022</);
    // The first view shows when there is no motion. The other views wait for their turn.
    assert.equal(countOf(svg, /class="view" style="animation-delay:0s">/g), 4);
    assert.equal(countOf(svg, /class="view" style="animation-delay:15s" opacity="0">/g), 4);
    assert.match(svg, /aria-label="GitHub: 894 contributions in the last year/);
  }
});

test('a user with no years gets a valid years view', () => {
  const entry = sampleWith(({ contributions }) => {
    contributions.years = [];
  });
  const svg = renderView('years', entry);
  assert.deepEqual(svgProblems(svg), []);
  assert.match(svg, />contributions in all years</);
});

test('a city card with no views fails', () => {
  assert.throws(() => renderGithubCity(sample(), theme, { views: [] }), /no views/);
});

test('the city settings come from profile-config.json', () => {
  assert.deepEqual(cardSettings(), { github: { cityViews: ['weeks'], autoSwitch: false } });
  const city = { views: ['months', 'days'], autoSwitch: true };
  const config = parseConfig({ github: { username: 'gh-user', city } });
  assert.deepEqual(cardSettings(config), {
    github: { cityViews: ['months', 'days'], autoSwitch: true },
  });
});

test('wrong city settings fail', () => {
  const settingsOf = (city: unknown) => cardSettings(parseConfig({ github: { city } }));
  const oneOfViews = /github\.city\.views\[0\]: must be one of days, weeks, months, years/;
  assert.throws(() => settingsOf({ views: ['hours'] }), oneOfViews);
  assert.throws(() => settingsOf({ views: 'days' }), /github\.city\.views: must be an array/);
  assert.throws(() => settingsOf({ views: [] }), /github\.city\.views must have some of/);
  assert.throws(() => settingsOf({ autoSwitch: 'yes' }), /autoSwitch: must be a boolean/);
});

test('the main city card follows the settings, and the view cards do not', () => {
  const cardsWith = (autoSwitch: boolean) => {
    const settings = cardSettings({ github: { city: { views: ['months', 'days'], autoSwitch } } });
    return renderCards(sampleStats(), theme, { settings });
  };
  const auto = cardsWith(true);
  assert.match(auto['github.svg'] ?? '', />Months<\/text>.*>Days<\/text>/);
  assert.doesNotMatch(auto['github-months.svg'] ?? '', /class="view"/);
  const first = cardsWith(false);
  assert.equal(first['github.svg'], first['github-months.svg']);
});
