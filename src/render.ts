// Makes the SVG cards from stats.json. It makes no network calls.
// Run: npm run render -- --stats <stats.json> --out <folder> --theme <name> --config <config>

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseArgs } from 'node:util';

import { type Card, type CardOf, CARDS, markStale } from './cards/index.ts';
import {
  type CardSettings,
  cardSettings,
  errorMessage,
  parseConfig,
  parseStats,
  type Platform,
  type Platforms,
  type Theme,
} from './shared/index.ts';
import { findTheme } from './themes/index.ts';

interface RenderOptions {
  readonly cards?: readonly Card[];
  readonly settings?: CardSettings;
}

// Returns { '<card name>.svg': svg } for each card whose platform is in `stats`.
// A card can return null to make no file.
export function renderCards(
  stats: unknown,
  theme: Theme,
  { cards = CARDS, settings = cardSettings() }: RenderOptions = {},
): Record<string, string> {
  const { platforms } = parseStats(stats);
  const files: Record<string, string> = {};
  for (const card of cards) {
    const svg = renderOne(card, platforms, theme, settings);
    if (svg !== null) files[`${card.name}.svg`] = svg;
  }
  return files;
}

function renderOne<P extends Platform>(
  card: CardOf<P>,
  platforms: Platforms,
  theme: Theme,
  settings: CardSettings,
): string | null {
  const entry = platforms[card.platform];
  if (!entry) return null;
  const svg = card.render(entry, theme, settings);
  return svg !== null && entry.stale ? markStale(svg, entry.fetchedAt, theme) : svg;
}

async function readJson(path: string): Promise<unknown> {
  return JSON.parse(await readFile(path, 'utf8'));
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      stats: { type: 'string', default: 'out/stats.json' },
      out: { type: 'string', default: 'out/cards' },
      theme: { type: 'string', default: 'tokyonight' },
      config: { type: 'string' },
    },
  });
  // The card settings come from profile-config.json. With no config, each card uses its defaults.
  const config = parseConfig(values.config === undefined ? {} : await readJson(values.config));
  const theme = findTheme(values.theme);
  const files = renderCards(await readJson(values.stats), theme, {
    settings: cardSettings(config),
  });
  await mkdir(values.out, { recursive: true });
  for (const [name, svg] of Object.entries(files)) await writeFile(join(values.out, name), svg);
  console.log(`Wrote ${Object.keys(files).length} cards to ${values.out}.`);
}

if (import.meta.main) {
  main().catch((error: unknown) => {
    console.error(errorMessage(error));
    process.exit(1);
  });
}
