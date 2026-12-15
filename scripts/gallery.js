// Makes docs/gallery/codeforces.md: the Codeforces card at each rank, with invented players.
// Run: npm run samples

import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import { SAMPLE_PLAYERS } from '../fixtures/codeforces-players.js';
import { renderCodeforces } from '../src/cards/codeforces/index.js';
import { nextRank, RANKS } from '../src/cards/codeforces/ranks.js';
import { formatNumber } from '../src/svg.js';
import theme from '../src/themes/tokyonight.js';

const ROOT = 'docs/gallery';

const SCENES = {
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

const slug = (name) => name.toLowerCase().replace(/[^a-z]+/g, '-');

function ratings(rank) {
  const next = nextRank(rank);
  if (rank === RANKS[0]) return `below ${formatNumber(next.from)}`;
  return next ? `${formatNumber(rank.from)} to ${formatNumber(next.from - 1)}` : `${formatNumber(rank.from)} and more`;
}

// Returns the files of the gallery as { path: content }.
export function buildGallery() {
  const files = {};
  const cells = SAMPLE_PLAYERS.map(({ rank: name, data }) => {
    const rank = RANKS.find((r) => r.name === name);
    const path = `codeforces/${slug(name)}.svg`;
    files[join(ROOT, path).replaceAll('\\', '/')] = renderCodeforces({ username: 'sample-player', data }, theme, { width: 414 });
    return `<img src="${path}" width="414" alt="Codeforces card of a sample ${name}"><br>**${name}**, ${ratings(rank)}: ${SCENES[rank.scene]}`;
  });
  const rows = [];
  for (let i = 0; i < cells.length; i += 2) rows.push(`| ${cells[i]} | ${cells[i + 1] ?? ''} |`);

  files[`${ROOT}/codeforces.md`] = `# Codeforces rank gallery

The Codeforces card at each of the 11 ranks. The rating history draws the mountain, and the rank chooses the scene.

The players on this page are invented. \`npm run samples\` makes this page and its cards again.

| | |
|---|---|
${rows.join('\n')}

The colours of the ranks follow Codeforces. The scenes, and the gold colour for 4,000 and more, are the design of this project.
`;
  return files;
}

async function main() {
  const files = buildGallery();
  for (const [path, content] of Object.entries(files)) {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, content);
  }
  console.log(`Wrote ${Object.keys(files).length} files to ${ROOT}.`);
}

if (import.meta.main) main();
