import { renderCodechef } from './codechef/index.js';
import { renderCodeforces } from './codeforces/index.js';
import { cardSettings } from '../config.js';
import { renderGithubCity, VIEWS } from './github/Overall/index.js';
import { renderGithubLanguages } from './github/Languages/index.js';
import { renderGithubRepo } from './github/Repo/index.js';
import { renderLeetcodeContest } from './leetcode/Contest/index.js';
import { renderLeetcode } from './leetcode/Problems/index.js';
import { FULL_WIDTH, HALF_WIDTH } from './utils/layout.js';

// The number of repo cards. The fetcher keeps this number of top repos.
const REPO_CARDS = 6;

// The main city card: all the views in turn with autoSwitch, or else the first view.
const cityViews = ({ github }) => (github.autoSwitch ? github.cityViews : github.cityViews.slice(0, 1));

// One entry for each card: { name, platform, render(entry, theme, settings) => svg string, or null for no card }.
// `entry` is stats.platforms[platform], and `settings` comes from cardSettings() in src/config.js.
export const CARDS = [
  { name: 'leetcode', platform: 'leetcode', render: (entry, theme) => renderLeetcode(entry, theme, { width: HALF_WIDTH }) },
  { name: 'leetcode-full', platform: 'leetcode', render: (entry, theme) => renderLeetcode(entry, theme, { width: FULL_WIDTH }) },
  { name: 'leetcode-contest', platform: 'leetcode', render: (entry, theme) => renderLeetcodeContest(entry, theme, { width: HALF_WIDTH }) },
  { name: 'leetcode-contest-full', platform: 'leetcode', render: (entry, theme) => renderLeetcodeContest(entry, theme, { width: FULL_WIDTH }) },
  { name: 'codeforces', platform: 'codeforces', render: (entry, theme) => renderCodeforces(entry, theme, { width: HALF_WIDTH }) },
  { name: 'codeforces-full', platform: 'codeforces', render: (entry, theme) => renderCodeforces(entry, theme, { width: FULL_WIDTH }) },
  { name: 'codechef', platform: 'codechef', render: (entry, theme) => renderCodechef(entry, theme, { width: HALF_WIDTH }) },
  { name: 'codechef-full', platform: 'codechef', render: (entry, theme) => renderCodechef(entry, theme, { width: FULL_WIDTH }) },
  { name: 'github', platform: 'github', render: (entry, theme, settings = cardSettings()) => renderGithubCity(entry, theme, { width: HALF_WIDTH, views: cityViews(settings) }) },
  { name: 'github-full', platform: 'github', render: (entry, theme, settings = cardSettings()) => renderGithubCity(entry, theme, { width: FULL_WIDTH, views: cityViews(settings) }) },
  // One city card for each view, so that a README can show one view only.
  ...VIEWS.flatMap((view) => [
    { name: `github-${view}`, platform: 'github', render: (entry, theme) => renderGithubCity(entry, theme, { width: HALF_WIDTH, views: [view] }) },
    { name: `github-${view}-full`, platform: 'github', render: (entry, theme) => renderGithubCity(entry, theme, { width: FULL_WIDTH, views: [view] }) },
  ]),
  { name: 'github-languages', platform: 'github', render: (entry, theme) => renderGithubLanguages(entry, theme, { width: HALF_WIDTH }) },
  { name: 'github-languages-full', platform: 'github', render: (entry, theme) => renderGithubLanguages(entry, theme, { width: FULL_WIDTH }) },
  // A user with fewer repos gets fewer repo cards.
  ...Array.from({ length: REPO_CARDS }, (_, index) => ({
    name: `github-repo-${index + 1}`,
    platform: 'github',
    render: (entry, theme) => (entry.data.topRepos[index] ? renderGithubRepo(entry.data.topRepos[index], theme, { width: HALF_WIDTH, index }) : null),
  })),
];
