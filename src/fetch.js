// Gets the data of each platform and writes stats.json.
// Run: npm run fetch -- --config <profile-config.json> --out <stats.json>

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { parseArgs } from 'node:util';

import { usernames } from './config.js';
import { FETCHERS } from './fetchers/index.js';
import { SCHEMA_VERSION, validateStats } from './schema.js';

export async function fetchStats(config, { fetchers = FETCHERS, fetch = globalThis.fetch, now = () => new Date() } = {}) {
  const names = usernames(config);
  const platforms = {};
  for (const [platform, fetcher] of Object.entries(fetchers)) {
    const username = names[platform];
    if (!username) continue;
    const data = await fetcher(username, { fetch });
    platforms[platform] = { username, fetchedAt: utc(now()), stale: false, data };
  }
  const stats = { schemaVersion: SCHEMA_VERSION, generatedAt: utc(now()), platforms };
  const errors = validateStats(stats);
  if (errors.length > 0) throw new Error(`stats.json is not valid:\n${errors.join('\n')}`);
  return stats;
}

function utc(date) {
  return date.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

async function main() {
  const { values } = parseArgs({
    options: {
      config: { type: 'string', default: 'profile-config.json' },
      out: { type: 'string', default: 'out/stats.json' },
    },
  });
  const config = JSON.parse(await readFile(values.config, 'utf8'));
  const stats = await fetchStats(config);
  await mkdir(dirname(values.out), { recursive: true });
  await writeFile(values.out, `${JSON.stringify(stats, null, 2)}\n`);
  console.log(`Wrote ${values.out} with: ${Object.keys(stats.platforms).join(', ') || 'no platforms'}.`);
}

if (import.meta.main) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
