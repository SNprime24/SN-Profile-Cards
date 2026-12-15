// Gets the data of each platform and writes stats.json.
// Run: npm run fetch -- --config <profile-config.json> --out <stats.json> --last <last stats.json>

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { parseArgs } from 'node:util';

import { usernames } from './config.js';
import { FETCHERS } from './fetchers/index.js';
import { SCHEMA_VERSION, validateStats } from './schema.js';

// Runs the fetchers at the same time. When a platform fails, its entry from `last` stays, with `stale: true`.
// A platform that fails and has no last entry gets no entry. The run fails only when all platforms fail.
export async function fetchStats(config, { fetchers = FETCHERS, fetch = globalThis.fetch, now = () => new Date(), last = null, log = console.error } = {}) {
  const names = usernames(config);
  const jobs = Object.entries(fetchers)
    .filter(([platform]) => names[platform])
    .map(([platform, fetcher]) => fetchPlatform(platform, names[platform], fetcher, { fetch, now }));
  const results = await Promise.all(jobs);

  const platforms = {};
  const failures = [];
  for (const { platform, username, entry, error } of results) {
    if (entry) {
      platforms[platform] = entry;
      continue;
    }
    failures.push(platform);
    const old = lastEntry(last, platform, username);
    log(`${platform}: the fetch failed. ${old ? `Kept the values from ${old.fetchedAt}.` : 'No last values, so it gets no card.'}\n  ${error.message}`);
    if (old) platforms[platform] = { ...old, stale: true };
  }
  if (results.length > 0 && failures.length === results.length) {
    throw new Error(`All platforms failed: ${failures.join(', ')}.`);
  }

  const stats = { schemaVersion: SCHEMA_VERSION, generatedAt: utc(now()), platforms };
  const errors = validateStats(stats);
  if (errors.length > 0) throw new Error(`stats.json is not valid:\n${errors.join('\n')}`);
  return stats;
}

// Returns { platform, username, entry } on success, or { platform, username, error } when the fetch fails
// or the data is not valid.
async function fetchPlatform(platform, username, fetcher, { fetch, now }) {
  try {
    const data = await fetcher(username, { fetch });
    const entry = { username, fetchedAt: utc(now()), stale: false, data };
    const errors = validateStats({ schemaVersion: SCHEMA_VERSION, generatedAt: entry.fetchedAt, platforms: { [platform]: entry } });
    if (errors.length > 0) throw new Error(`The data is not valid:\n${errors.join('\n')}`);
    return { platform, username, entry };
  } catch (error) {
    return { platform, username, error };
  }
}

// The last good entry of a platform, or null. The values of a different username are not used.
function lastEntry(last, platform, username) {
  const old = last?.platforms?.[platform];
  return old && old.username === username ? old : null;
}

// Reads the last stats.json. Returns null when there is no file or when the file is not valid,
// so that a bad old file does not stop the run.
export async function readLastStats(path, { log = console.error } = {}) {
  let text;
  try {
    text = await readFile(path, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
  try {
    const stats = JSON.parse(text);
    const errors = validateStats(stats);
    if (errors.length === 0) return stats;
    log(`${path} is not valid, so the run uses no last values:\n${errors.join('\n')}`);
  } catch (error) {
    log(`${path} is not valid JSON, so the run uses no last values: ${error.message}`);
  }
  return null;
}

function utc(date) {
  return date.toISOString().replace(/\.\d{3}Z$/, 'Z');
}

async function main() {
  const { values } = parseArgs({
    options: {
      config: { type: 'string', default: 'profile-config.json' },
      out: { type: 'string', default: 'out/stats.json' },
      // The stats.json of the last run. With no value, the run reads the file at --out before it writes it.
      last: { type: 'string' },
    },
  });
  const config = JSON.parse(await readFile(values.config, 'utf8'));
  const last = await readLastStats(values.last ?? values.out);
  const stats = await fetchStats(config, { last });
  await mkdir(dirname(values.out), { recursive: true });
  await writeFile(values.out, `${JSON.stringify(stats, null, 2)}\n`);
  const names = Object.entries(stats.platforms).map(([name, entry]) => (entry.stale ? `${name} (old values)` : name));
  console.log(`Wrote ${values.out} with: ${names.join(', ') || 'no platforms'}.`);
}

if (import.meta.main) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
