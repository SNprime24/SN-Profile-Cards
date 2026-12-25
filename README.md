# SN-Profile-Cards

Self-made SVG stats cards for a GitHub profile README, updated daily by a GitHub Action.

The fetchers get the data from GitHub, LeetCode, Codeforces and CodeChef, and write `stats.json`. The renderer reads `stats.json` and makes the SVG cards. It makes no network calls. [`docs/stats-schema.md`](docs/stats-schema.md) describes `stats.json`.

> **Status:** `v0.1.0`. The Codeforces, CodeChef, LeetCode and GitHub cards are ready. The [SNprime24 profile](https://github.com/SNprime24) uses them every day.

## Use it in your profile

Run the code from a workflow in your profile repo. The workflow checks out this repo at a release tag, fetches the stats, makes the cards and commits them. [`profile-cards.yml`](https://github.com/SNprime24/SNprime24/blob/main/.github/workflows/profile-cards.yml) in SNprime24/SNprime24 is the full example.

1. Add `profile-config.json` to your profile repo, with your usernames. See `fixtures/sample-config.json`.
2. Add a workflow with these steps:

   ```yaml
   on:
     schedule:
       - cron: '0 19 * * *'
     workflow_dispatch: {}

   permissions:
     contents: write

   jobs:
     cards:
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@v7
         - uses: actions/checkout@v7
           with:
             repository: SNprime24/SN-Profile-Cards
             ref: v0.1.0
             path: .profile-cards
         - uses: actions/setup-node@v7
           with:
             node-version: 24
         - run: node .profile-cards/src/fetch.js --config profile-config.json --out assets/data/stats.json
           env:
             GITHUB_TOKEN: ${{ github.token }}
         - run: node .profile-cards/src/render.js --stats assets/data/stats.json --config profile-config.json --theme tokyonight --out assets/cards
         - run: |
             git add assets
             git diff --staged --quiet && exit 0
             git config user.name "github-actions[bot]"
             git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
             git commit -m "Update the profile cards"
             git push
   ```

3. Show a card in your README: `<img src="assets/cards/codeforces.svg" width="414">`.

The files in `v0.1.0` are `fetch.js` and `render.js`. In a later release, they are `fetch.ts` and `render.ts`. Change the 2 names when you change the tag.

Use a release tag in `ref`, for example `v0.1.0`. Then a change on `main` cannot break your profile. The [releases](https://github.com/SNprime24/SN-Profile-Cards/releases) page lists the tags.

This short example commits each day, because `stats.json` gets new times on each run. The SNprime24 workflow has one more step: it keeps the old `stats.json` when only the times changed.

## Cards

### Codeforces

The rating history is a mountain. The flag is on the highest rating, and the climber is at the rating now. The dashed line is the next rank, and each tree is the number of problems solved at one difficulty. Each of the 11 ranks, from Newbie to tourist, has its own scene.

| File | Size |
|---|---|
| `codeforces.svg` | 414 × 596, for half of the README width |
| `codeforces-full.svg` | 840 × 520, for the full README width |

<p align="center"><img src="docs/cards/codeforces.svg" width="414" alt="Sample Codeforces card, half width"></p>
<p align="center"><img src="docs/cards/codeforces-full.svg" width="840" alt="Sample Codeforces card, full width"></p>

The player in these cards is invented. The motion uses only CSS, and it stops for a viewer who asks for less motion. The [rank gallery](docs/gallery/codeforces.md) shows the card at each rank.

### CodeChef

A lantern festival at night. One lantern is lit for each star, in the colour of that star. The rating history is a string of bulbs over the star bands, and the bands from 1 to 5 stars always show. The dashed line is the next star. Fireworks fill the sky, with more for each star, and a crowd walks between food stalls. A stall is always lower than the bulbs above it.

CodeChef has no official API, so the fetcher reads the public profile page. When the page changes, the fetcher stops with an error. It does not return wrong values.

| File | Size |
|---|---|
| `codechef.svg` | 414 × 596, for half of the README width |
| `codechef-full.svg` | 840 × 520, for the full README width |

<p align="center"><img src="docs/cards/codechef.svg" width="414" alt="Sample CodeChef card, half width"></p>
<p align="center"><img src="docs/cards/codechef-full.svg" width="840" alt="Sample CodeChef card, full width"></p>

The player in these cards is invented.

### LeetCode

Two cards in one garden at night.

The problems card is a bonsai. The tree grows through 5 stages with the solved count: seedling (0), sapling (50), young tree (200), bonsai (500) and old maple (1,000). The leaves have the LeetCode colours: teal for Easy, amber for Medium and red for Hard. The share of each colour is the share of the solved problems. At full width, the card also lists the last 5 problems that the user solved.

The contest card is a bamboo grove. Each contest is one stalk, and its height is the rating after that contest. The grove shows the last 40 contests. The gold stalk is the highest rating of these contests, and the ring is the last contest. One firefly flies for each contest, up to 40. The header shows the top % and the contest badge, for example Knight or Guardian. The facts use all contests.

The fetcher uses the public GraphQL endpoint of leetcode.com. It is not an official API, and it needs no token. It can block the IP addresses of some servers.

| File | Size |
|---|---|
| `leetcode.svg` | 414 × 596, the problems card for half of the README width |
| `leetcode-full.svg` | 840 × 520, the problems card for the full README width, with the recently solved list |
| `leetcode-contest.svg` | 414 × 596, the contest card for half of the README width |
| `leetcode-contest-full.svg` | 840 × 520, the contest card for the full README width |

<p align="center"><img src="docs/cards/leetcode.svg" width="414" alt="Sample LeetCode problems card, half width"> <img src="docs/cards/leetcode-contest.svg" width="414" alt="Sample LeetCode contest card, half width"></p>
<p align="center"><img src="docs/cards/leetcode-full.svg" width="840" alt="Sample LeetCode problems card, full width"></p>
<p align="center"><img src="docs/cards/leetcode-contest-full.svg" width="840" alt="Sample LeetCode contest card, full width"></p>

The player in these cards is invented.

### GitHub

A city at night. A taller building has more contributions, and the lit windows show the busy days. The flag is on the busiest building, and the moon shows the current streak. The Taj Mahal and India Gate stand behind the city, and kites, fireworks and shooting stars fill the sky.

The city card has 4 views. The number under the title counts the same days as the view.

| View | One building for each | Number under the title |
|---|---|---|
| `days` | day of the last 30 days | contributions in the last month |
| `weeks` | week of the last year | contributions in the last year |
| `months` | month of the last year | contributions in the last year |
| `years` | year since the first contribution | contributions since that year |

Each view has its own card file. `github.svg` uses the `github.city` setting in `profile-config.json`:

```json
"github": {
  "username": "your-name",
  "city": { "views": ["weeks", "months", "years", "days"], "autoSwitch": true }
}
```

- `views`: the views for `github.svg`, in order. The default is `["weeks"]`.
- `autoSwitch`: with `true`, `github.svg` shows each view for 5 seconds, in turn, with tabs that show the view names. With `false` (the default), `github.svg` shows only the first view. A viewer who asks for less motion sees only the first view.

The languages card is a metro line. Each coloured section is the share of one language. The card leaves out Jupyter notebooks, because a notebook file also holds its output. Each repo card is a small shop with the name, the description, the main language and the stars of one repo.

The fetcher uses the GitHub GraphQL API. It needs a token in `GITHUB_TOKEN`.

| File | Size |
|---|---|
| `github.svg` | 414 × 596, for half of the README width. It follows the `github.city` setting. |
| `github-full.svg` | 840 × 520, for the full README width. It follows the `github.city` setting. |
| `github-days.svg`, `github-weeks.svg`, `github-months.svg`, `github-years.svg` | 414 × 596, one view only. Each also has a `-full` file of 840 × 520. |
| `github-languages.svg` | 414 × 236, with the 4 largest languages |
| `github-languages-full.svg` | 840 × 236, with the 6 largest languages |
| `github-repo-1.svg` to `github-repo-6.svg` | 414 × 206, one for each top repo by stars |

<p align="center"><img src="docs/cards/github.svg" width="414" alt="Sample GitHub city card with the auto switch, half width"></p>
<p align="center"><img src="docs/cards/github-full.svg" width="840" alt="Sample GitHub city card with the auto switch, full width"></p>
<p align="center"><img src="docs/cards/github-days.svg" width="414" alt="Sample GitHub city card, days view"> <img src="docs/cards/github-years.svg" width="414" alt="Sample GitHub city card, years view"></p>
<p align="center"><img src="docs/cards/github-languages-full.svg" width="840" alt="Sample GitHub languages card, full width"></p>
<p align="center"><img src="docs/cards/github-repo-1.svg" width="414" alt="Sample GitHub repo card"> <img src="docs/cards/github-repo-2.svg" width="414" alt="Sample GitHub repo card"></p>

The user in these cards is invented, and `fixtures/sample-config.json` turns on the auto switch. A user with fewer than 6 repos gets fewer repo cards.

## Development

You need Node 24 or later. The code is TypeScript, and Node runs it directly, with no build. To run the cards you need no packages. To run the checks, install the tools with `npm install`.

```bash
npm run check   # run all checks: the types, the lint, the format, the import cycles and the tests
npm test        # run only the tests (no network calls)
npm run format  # correct the format of the files
npm run fetch -- --config profile-config.json --out out/stats.json
npm run render -- --stats fixtures/sample-stats.json --config fixtures/sample-config.json --out out/cards
npm run samples # make the cards in docs/cards and docs/gallery again, after a design change
```

[`docs/code-style.md`](docs/code-style.md) has the code style rules and describes each check.

### When a platform fails

The fetch runs the fetchers at the same time. When one platform fails, the run keeps the values of that platform from the last `stats.json`:

- The entry gets `stale: true` and keeps its old `fetchedAt`.
- The job log shows the error of each failed platform.
- Each card of that platform shows "Last updated <date>" in a strip at the bottom.
- A failed platform with no last values gets no card. The run does not fail for it.
- The run fails only when all platforms fail.

The run reads the last `stats.json` from `--out` before it writes the new file. To read it from a different file, add `--last <path>`. The run does not use last values of a different username.

`out/` is not committed. A test compares `docs/cards/` and `docs/gallery/` with the renderer, so run `npm run samples` after each design change. Look at the new cards before you commit them.

## Layout

```text
src/fetch.ts        Gets the data of each platform and writes stats.json
src/render.ts       Makes the SVG cards from stats.json
src/spec/           Specs that check JSON data and give its TypeScript type
src/shared/         Shared code: the stats.json schema, the config, the theme type and the SVG helpers
src/fetchers/       One fetcher for each platform
src/cards/          One folder for each platform
src/cards/github/   One folder for each GitHub card: Overall (the city), Languages and Repo
src/cards/leetcode/ One folder for each LeetCode card: Problems (the bonsai) and Contest (the bamboo), and shared/ for both
src/cards/utils/    Shared parts of the cards: the frame, header, badge, facts panel, sky and label placer
src/themes/         The colour themes of the cards
fixtures/           Sample data and sample players, not real data
docs/cards/         Sample cards, made from fixtures/
docs/gallery/       The cards at each rank, made from fixtures/
test/               Tests, run with node:test
tools/              The checks, and the script that makes the sample files in docs/
```
