// The stats.json schema. docs/stats-schema.md describes the same fields.

export const SCHEMA_VERSION = 1;
export const PLATFORMS = ['github', 'leetcode', 'codeforces', 'codechef'];

const nullable = (spec) => ({ ...spec, nullable: true });
const obj = (fields) => ({ type: 'object', fields });
const arr = (items) => ({ type: 'array', items });
const str = { type: 'string' };
const int = { type: 'integer', min: 0 };
const num = { type: 'number', min: 0 };
// A Codeforces rating can be less than 0.
const rating = { type: 'integer' };
const date = { type: 'date' };
const datetime = { type: 'datetime' };
const difficulty = { type: 'string', values: ['Easy', 'Medium', 'Hard'] };

const streak = obj({ length: int, start: nullable(date), end: nullable(date) });

const DATA = {
  github: obj({
    name: nullable(str),
    followers: int,
    publicRepos: int,
    totalStars: int,
    totalCommits: int,
    totalPullRequests: int,
    totalIssues: int,
    contributions: obj({
      total: int,
      currentStreak: streak,
      longestStreak: streak,
      calendar: arr(obj({ date, count: int })),
      years: arr(obj({ year: int, total: int })),
    }),
    topRepos: arr(obj({
      name: str,
      description: nullable(str),
      stars: int,
      forks: int,
      language: nullable(str),
      languageColor: nullable(str),
    })),
    languages: arr(obj({ name: str, color: nullable(str), percent: num })),
  }),
  leetcode: obj({
    ranking: nullable(int),
    solved: obj({ all: int, easy: int, medium: int, hard: int }),
    totals: obj({ all: int, easy: int, medium: int, hard: int }),
    recent: arr(obj({ title: str, slug: str, difficulty, date: datetime })),
    contest: nullable(obj({
      rating: num,
      globalRanking: int,
      attended: int,
      topPercentage: num,
      badge: nullable(str),
    })),
    history: arr(obj({ name: str, date, rating: num, ranking: int })),
  }),
  codeforces: obj({
    rating: nullable(rating),
    maxRating: nullable(rating),
    rank: nullable(str),
    maxRank: nullable(str),
    contests: int,
    history: arr(obj({ contestId: int, name: str, date, rating, place: int })),
    solved: obj({ total: int, byDifficulty: arr(obj({ difficulty: int, count: int })) }),
  }),
  codechef: obj({
    rating: nullable(int),
    highestRating: nullable(int),
    stars: int,
    division: nullable(str),
    globalRank: nullable(int),
    countryRank: nullable(int),
    contests: int,
    problemsSolved: int,
    history: arr(obj({ code: str, name: str, date, rating: int, place: int })),
  }),
};

const platform = (name) => obj({
  username: str,
  fetchedAt: datetime,
  stale: { type: 'boolean' },
  data: DATA[name],
});

const STATS = obj({
  schemaVersion: { type: 'integer', equals: SCHEMA_VERSION },
  generatedAt: datetime,
  // A platform that was never fetched has no entry.
  platforms: {
    type: 'object',
    optionalFields: true,
    fields: Object.fromEntries(PLATFORMS.map((name) => [name, platform(name)])),
  },
});

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const DATETIME_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

function typeOf(value) {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  return typeof value;
}

function check(value, spec, path, errors) {
  if (value === null) {
    if (!spec.nullable) errors.push(`${path}: must not be null`);
    return;
  }
  const fail = (msg) => errors.push(`${path}: ${msg}, got ${JSON.stringify(value)}`);

  switch (spec.type) {
    case 'string':
      if (typeof value !== 'string') fail('must be a string');
      else if (spec.values && !spec.values.includes(value)) fail(`must be one of ${spec.values.join(', ')}`);
      break;
    case 'boolean':
      if (typeof value !== 'boolean') fail('must be a boolean');
      break;
    case 'integer':
    case 'number':
      if (typeof value !== 'number' || !Number.isFinite(value)) return fail(`must be a ${spec.type}`);
      if (spec.type === 'integer' && !Number.isInteger(value)) return fail('must be an integer');
      if (spec.min !== undefined && value < spec.min) fail(`must be ${spec.min} or more`);
      if (spec.equals !== undefined && value !== spec.equals) fail(`must be ${spec.equals}`);
      break;
    case 'date':
      if (typeof value !== 'string' || !DATE_RE.test(value) || Number.isNaN(Date.parse(value))) {
        fail('must be a date (YYYY-MM-DD)');
      }
      break;
    case 'datetime':
      if (typeof value !== 'string' || !DATETIME_RE.test(value) || Number.isNaN(Date.parse(value))) {
        fail('must be a UTC time (YYYY-MM-DDTHH:MM:SSZ)');
      }
      break;
    case 'array':
      if (!Array.isArray(value)) return fail('must be an array');
      value.forEach((item, i) => check(item, spec.items, `${path}[${i}]`, errors));
      break;
    case 'object': {
      if (typeOf(value) !== 'object') return fail('must be an object');
      for (const key of Object.keys(value)) {
        if (!(key in spec.fields)) errors.push(`${path}.${key}: unknown field`);
      }
      for (const [key, fieldSpec] of Object.entries(spec.fields)) {
        if (key in value) check(value[key], fieldSpec, `${path}.${key}`, errors);
        else if (!spec.optionalFields) errors.push(`${path}.${key}: missing field`);
      }
      break;
    }
    default:
      throw new Error(`Unknown spec type ${spec.type} at ${path}`);
  }
}

// Returns the list of problems in a stats object. An empty list means that it is valid.
export function validateStats(stats) {
  const errors = [];
  check(stats, STATS, '$', errors);
  return errors;
}
