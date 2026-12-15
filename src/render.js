// Makes the SVG cards from stats.json. It makes no network calls.
// Run: npm run render -- --stats <stats.json> --out <folder> --theme <name> --config <profile-config.json>

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

import { CARDS } from './cards/index.js';
import { markStale } from './cards/utils/card.js';
import { cardSettings } from './config.js';
import { validateStats } from './schema.js';

// Returns { '<card name>.svg': svg } for each card whose platform is in stats. A card can return null to make no file.
// `settings` comes from cardSettings(config).
export function renderCards(stats, theme, { cards = CARDS, settings = cardSettings() } = {}) {
  const errors = validateStats(stats);
  if (errors.length > 0) throw new Error(`stats.json is not valid:\n${errors.join('\n')}`);
  const files = {};
  for (const card of cards) {
    const entry = stats.platforms[card.platform];
    const svg = entry ? card.render(entry, theme, settings) : null;
    if (svg) files[`${card.name}.svg`] = entry.stale ? markStale(svg, entry.fetchedAt, theme) : svg;
  }
  return files;
}

async function loadTheme(name) {
  if (!/^[a-z0-9-]+$/.test(name)) throw new Error(`Theme name is not valid: ${name}`);
  const module = await import(`./themes/${name}.js`);
  return module.default;
}

async function main() {
  const { values } = parseArgs({
    options: {
      stats: { type: 'string', default: 'out/stats.json' },
      out: { type: 'string', default: 'out/cards' },
      theme: { type: 'string', default: 'tokyonight' },
      config: { type: 'string' },
    },
  });
  const stats = JSON.parse(await readFile(values.stats, 'utf8'));
  const theme = CARDS.length > 0 ? await loadTheme(values.theme) : null;
  // The card settings come from profile-config.json. With no config, each card uses its defaults.
  const settings = cardSettings(values.config ? JSON.parse(await readFile(values.config, 'utf8')) : {});
  const files = renderCards(stats, theme, { settings });
  await mkdir(values.out, { recursive: true });
  for (const [name, svg] of Object.entries(files)) await writeFile(join(values.out, name), svg);
  console.log(`Wrote ${Object.keys(files).length} cards to ${values.out}.`);
}

if (import.meta.main) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
