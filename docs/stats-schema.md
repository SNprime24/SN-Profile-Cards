# stats.json schema

`stats.json` is the only link between the fetchers and the renderer. The fetchers write it, and the renderer reads it. The renderer makes no network calls.

The code version of this schema is [`src/shared/schema.ts`](../src/shared/schema.ts). When you change a field, change both files. If a change can break an old `stats.json`, increase `schemaVersion`.

## Rules

- All times are UTC, in the format `YYYY-MM-DDTHH:MM:SSZ`.
- All dates are in the format `YYYY-MM-DD`.
- Counts are integers, 0 or more. Only a Codeforces rating can be less than 0.
- A field with `| null` can be `null`, for example a rating before the first rated contest.
- A field that is not in this document is an error.

## Top level

| Field | Type | Meaning |
|---|---|---|
| `schemaVersion` | integer | The version of this schema. Now `1`. |
| `generatedAt` | time | When the run wrote this file. |
| `platforms` | object | One entry for each platform: `github`, `leetcode`, `codeforces`, `codechef`. A platform that was never fetched has no entry. |

## Platform entry

Each entry in `platforms` has these fields:

| Field | Type | Meaning |
|---|---|---|
| `username` | string | The username on the platform. |
| `fetchedAt` | time | When the fetcher last got good data for this platform. |
| `stale` | boolean | `true` when the last fetch failed and `data` is from an earlier run. |
| `data` | object | The data of the platform. See below. |

## `github.data`

| Field | Type | Meaning |
|---|---|---|
| `name` | string \| null | The display name. |
| `followers` | integer | Followers. |
| `publicRepos` | integer | Public repos that the user owns, with no forks. |
| `totalStars` | integer | Stars on those repos. |
| `totalCommits` | integer | Commits in the last year. |
| `totalPullRequests` | integer | Pull requests in the last year. |
| `totalIssues` | integer | Issues in the last year. |
| `contributions.total` | integer | Contributions in the last year. |
| `contributions.currentStreak` | streak | The streak that includes today or yesterday. |
| `contributions.longestStreak` | streak | The longest streak in all years. |
| `contributions.calendar` | list of `{ date, count }` | Contributions for each day of the last year. |
| `contributions.years` | list of `{ year, total }` | Contributions in each year since the first contribution, oldest first. |
| `topRepos` | list | `{ name, description, stars, forks, language, languageColor }`. `description`, `language` and `languageColor` can be `null`. |
| `languages` | list | `{ name, color, percent }`. `color` can be `null`. |

A **streak** is `{ length, start, end }`. `start` and `end` are dates, or `null` when `length` is 0.

## `leetcode.data`

| Field | Type | Meaning |
|---|---|---|
| `ranking` | integer \| null | The global ranking of the profile. |
| `solved` | `{ all, easy, medium, hard }` | Problems solved. |
| `totals` | `{ all, easy, medium, hard }` | All problems on LeetCode. |
| `recent` | list | `{ title, slug, difficulty, date }`, the last 5 different problems that the user solved, newest first. `difficulty` is `Easy`, `Medium` or `Hard`. `date` is the time of the accepted answer. |
| `contest` | object \| null | `{ rating, globalRanking, attended, topPercentage, badge }`. `null` before the first contest. `rating` and `topPercentage` are numbers, not integers. `badge` is the contest badge, for example `Knight` or `Guardian`, or `null`. |
| `history` | list | `{ name, date, rating, ranking }`, the rating and the place after each contest that the user attended, oldest first. `rating` is a number, not an integer. |

## `codeforces.data`

| Field | Type | Meaning |
|---|---|---|
| `rating` | integer \| null | The current rating. |
| `maxRating` | integer \| null | The highest rating. |
| `rank` | string \| null | The current rank, for example `specialist`. |
| `maxRank` | string \| null | The highest rank. |
| `contests` | integer | Rated contests. |
| `history` | list | `{ contestId, name, date, rating, place }`, the rating and the place after each rated contest, oldest first. |
| `solved.total` | integer | Different problems solved. Some problems have no difficulty, so this can be more than the sum of `byDifficulty`. |
| `solved.byDifficulty` | list | `{ difficulty, count }`, the problems solved at each difficulty, lowest difficulty first. |

## `codechef.data`

| Field | Type | Meaning |
|---|---|---|
| `rating` | integer \| null | The current rating. |
| `highestRating` | integer \| null | The highest rating. |
| `stars` | integer | Stars, 0 to 7. 0 before the first rated contest. |
| `division` | string \| null | The division, for example `Div 2`. |
| `globalRank` | integer \| null | The global rank. |
| `countryRank` | integer \| null | The country rank. |
| `contests` | integer | Contests. |
| `problemsSolved` | integer | Problems solved. |
| `history` | list | `{ code, name, date, rating, place }`, the rating and the place after each rated contest, oldest first. |

## Example

[`fixtures/sample-stats.json`](../fixtures/sample-stats.json) has sample data for all 4 platforms. The data is not real.
