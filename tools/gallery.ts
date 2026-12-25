// Makes the sample files in docs/: the sample cards and the gallery of the Codeforces ranks.

import { readFileSync } from 'node:fs';

import { SAMPLE_PLAYERS } from '../fixtures/codeforces-players.ts';
import { renderCodeforces } from '../src/cards/codeforces/index.ts';
import { nextRank, type Rank, RANKS, type SceneName } from '../src/cards/codeforces/ranks.ts';
import { renderCards } from '../src/render.ts';
import { cardSettings, formatNumber, itemAt, parseConfig } from '../src/shared/index.ts';
import { findTheme } from '../src/themes/index.ts';

const CARDS_FOLDER = 'docs/cards';
const GALLERY_FOLDER = 'docs/gallery';
const CARD_WIDTH = 414;
const THEME = findTheme('tokyonight');

const SCENES: Readonly<Record<SceneName, string>> = {
  camp: 'a camp at the foot of the mountain',
  fireflies: 'green hills with fireflies',
  aurora: 'northern lights',
  moon: 'a full moon and falling snow',
  meteors: 'violet light and meteors',
  sunrise: 'a sunrise',
  clouds: 'above a sea of clouds',
  volcano: 'a volcano with lava',
  storm: 'the volcano in a storm',
  space: 'space, with a planet',
  summit: 'a golden summit',
};

// Maps the path of a file from the repo root to its content.
type Files = Record<string, string>;

function readFixture(name: string): unknown {
  return JSON.parse(readFileSync(new URL(`../fixtures/${name}`, import.meta.url), 'utf8'));
}

// The files in docs/cards, from the sample stats and the sample config.
export function buildSampleCards(): Files {
  const settings = cardSettings(parseConfig(readFixture('sample-config.json')));
  const cards = renderCards(readFixture('sample-stats.json'), THEME, { settings });
  return Object.fromEntries(
    Object.entries(cards).map(([name, svg]) => [`${CARDS_FOLDER}/${name}`, svg]),
  );
}

const slug = (name: string): string => name.toLowerCase().replace(/[^a-z]+/g, '-');

function ratings(rank: Rank): string {
  const next = nextRank(rank);
  if (!next) return `${formatNumber(rank.from)} and more`;
  if (rank === RANKS[0]) return `below ${formatNumber(next.from)}`;
  return `${formatNumber(rank.from)} to ${formatNumber(next.from - 1)}`;
}

// The files in docs/gallery: one card for each rank, and the page that shows them.
export function buildGallery(): Files {
  const files: Files = {};
  const cells = SAMPLE_PLAYERS.map(({ rank: name, data }, i) => {
    const rank = itemAt(RANKS, i);
    const path = `codeforces/${slug(name)}.svg`;
    const entry = { username: 'sample-player', data };
    files[`${GALLERY_FOLDER}/${path}`] = renderCodeforces(entry, THEME, { width: CARD_WIDTH });
    const image = `<img src="${path}" width="414" alt="Codeforces card of a sample ${name}">`;
    return `${image}<br>**${name}**, ${ratings(rank)}: ${SCENES[rank.scene]}`;
  });
  const rows: string[] = [];
  for (let i = 0; i < cells.length; i += 2) {
    rows.push(`| ${itemAt(cells, i)} | ${cells[i + 1] ?? ''} |`);
  }
  files[`${GALLERY_FOLDER}/codeforces.md`] = galleryPage(rows);
  return files;
}

function galleryPage(rows: readonly string[]): string {
  return [
    '# Codeforces rank gallery',
    '',
    'The Codeforces card at each of the 11 ranks. The rating history draws the mountain, ' +
      'and the rank chooses the scene.',
    '',
    'The players on this page are invented. `npm run samples` makes this page and its cards again.',
    '',
    '| | |',
    '|---|---|',
    ...rows,
    '',
    'The colours of the ranks follow Codeforces. The scenes, and the gold colour for 4,000 ' +
      'and more, are the design of this project.',
    '',
  ].join('\n');
}
