// Gets the data of each platform and writes stats.json. The options are in `readOptions`.
// Run: npm run fetch -- --config <profile-config.json> --out <stats.json>

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { parseArgs } from 'node:util';

import { type Fetch, type Fetcher, FETCHERS } from './fetchers/index.ts';
import {
  errorMessage,
  isPlatform,
  itemAt,
  parseConfig,
  parseStats,
  type Platform,
  type PlatformEntry,
  type Platforms,
  type ProfileConfig,
  SCHEMA_VERSION,
  type Stats,
  usernames,
  utcTime,
} from './shared/index.ts';

type Log = (line: string) => void;

interface FetchOptions {
  readonly fetchers?: Readonly<Partial<Record<Platform, Fetcher>>>;
  readonly fetch?: Fetch;
  readonly now?: () => Date;
  // The stats of the last run, for a platform that fails.
  readonly last?: Stats | null;
  readonly log?: Log;
}
interface Job {
  readonly platform: Platform;
  readonly username: string;
  readonly fetcher: Fetcher;
}

const logError: Log = (line) => {
  console.error(line);
};

// Runs the fetchers at the same time. When a platform fails, its entry from `last` stays,
// with `stale: true`. A platform that fails and has no last entry gets no entry.
// The run fails only when all platforms fail.
export async function fetchStats(
  config: ProfileConfig,
  options: FetchOptions = {},
): Promise<Stats> {
  const { fetchers = FETCHERS, fetch = globalThis.fetch, log = logError } = options;
  const { now = () => new Date(), last = null } = options;
  const jobs = jobsOf(config, fetchers);
  const results = await Promise.allSettled(jobs.map((job) => runJob(job, fetch, now)));

  const platforms: Platforms = {};
  const failures: Platform[] = [];
  for (const [i, { platform, username }] of jobs.entries()) {
    const result = itemAt(results, i);
    if (result.status === 'fulfilled') {
      Object.assign(platforms, result.value);
      continue;
    }
    failures.push(platform);
    const old = keepLastEntry(platforms, last, platform, username);
    const action = old
      ? `Kept the values from ${old.fetchedAt}.`
      : 'No last values, so it gets no card.';
    log(`${platform}: the fetch failed. ${action}\n  ${errorMessage(result.reason)}`);
  }
  if (jobs.length > 0 && failures.length === jobs.length) {
    throw new Error(`All platforms failed: ${failures.join(', ')}.`);
  }
  return parseStats(statsOf(utcTime(now()), platforms));
}

const statsOf = (generatedAt: string, platforms: unknown) => ({
  schemaVersion: SCHEMA_VERSION,
  generatedAt,
  platforms,
});

// One job for each fetcher that has a username in the config.
function jobsOf(config: ProfileConfig, fetchers: NonNullable<FetchOptions['fetchers']>): Job[] {
  const names = usernames(config);
  return Object.entries(fetchers).flatMap(([platform, fetcher]) => {
    const username = isPlatform(platform) ? names[platform] : null;
    return isPlatform(platform) && username ? [{ platform, username, fetcher }] : [];
  });
}

// Returns the new entry as { <platform>: entry }. It fails when the data is not valid.
async function runJob(job: Job, fetch: Fetch, now: () => Date): Promise<Platforms> {
  const { platform, username, fetcher } = job;
  const data = await fetcher(username, { fetch });
  const fetchedAt = utcTime(now());
  const platforms = { [platform]: { username, fetchedAt, stale: false, data } };
  return parseStats(statsOf(fetchedAt, platforms), 'The data is not valid').platforms;
}

// Copies the last good entry of a platform to `platforms`, and marks it as old. Returns the entry,
// or null when there is none. The values of a different username are not used.
function keepLastEntry<P extends Platform>(
  platforms: Platforms,
  last: Stats | null,
  platform: P,
  username: string,
): PlatformEntry<P> | null {
  const old = last?.platforms[platform];
  if (old?.username !== username) return null;
  const entry = { ...old, stale: true };
  platforms[platform] = entry;
  return entry;
}

// Reads the last stats.json. Returns null when there is no file or when the file is not valid,
// so that a bad old file does not stop the run.
export async function readLastStats(
  path: string,
  { log = logError }: { readonly log?: Log } = {},
): Promise<Stats | null> {
  let text: string;
  try {
    text = await readFile(path, 'utf8');
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return null;
    throw error;
  }
  try {
    return parseStats(JSON.parse(text));
  } catch (error) {
    log(`The run uses no last values, because it cannot use ${path}: ${errorMessage(error)}`);
    return null;
  }
}

function readOptions() {
  return parseArgs({
    options: {
      config: { type: 'string', default: 'profile-config.json' },
      out: { type: 'string', default: 'out/stats.json' },
      // The stats.json of the last run. With no value, the run reads the file at --out
      // before it writes it.
      last: { type: 'string' },
    },
  }).values;
}

async function main(): Promise<void> {
  const { config, out, last } = readOptions();
  const profile = parseConfig(JSON.parse(await readFile(config, 'utf8')));
  const stats = await fetchStats(profile, { last: await readLastStats(last ?? out) });
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, `${JSON.stringify(stats, null, 2)}\n`);
  const names = Object.entries(stats.platforms).map(([name, entry]) =>
    entry.stale ? `${name} (old values)` : name,
  );
  console.log(`Wrote ${out} with: ${names.join(', ') || 'no platforms'}.`);
}

if (import.meta.main) {
  main().catch((error: unknown) => {
    console.error(errorMessage(error));
    process.exit(1);
  });
}
