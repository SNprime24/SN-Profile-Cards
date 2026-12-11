# SN-Profile-Cards

Self-made SVG stats cards for a GitHub profile README, updated daily by a GitHub Action.

The fetchers get the data from GitHub, LeetCode, Codeforces and CodeChef, and write `stats.json`. The renderer reads `stats.json` and makes the SVG cards. It makes no network calls. [`docs/stats-schema.md`](docs/stats-schema.md) describes `stats.json`.

> **Status:** in development. The fetchers, the cards and the workflow are not ready yet.

## Development

You need Node 24 or later. The project has no packages, so you do not run `npm install`.

```bash
npm test        # run the tests (no network calls)
npm run lint    # check the syntax and the format of the files
npm run fetch -- --config profile-config.json --out out/stats.json
npm run render -- --stats fixtures/sample-stats.json --out out/cards
```

`out/` is not committed.

## Layout

```text
src/fetch.js        Gets the data of each platform and writes stats.json
src/render.js       Makes the SVG cards from stats.json
src/schema.js       The stats.json schema and its check
src/fetchers/       One fetcher for each platform
src/cards/          One file for each card
src/themes/         The colour themes of the cards
fixtures/           Sample data, not real data
test/               Tests, run with node:test
scripts/lint.js     The lint check
```
