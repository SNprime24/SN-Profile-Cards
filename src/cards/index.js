import { renderCodechef } from './codechef/index.js';
import { renderCodeforces } from './codeforces/index.js';
import { renderGithubCity } from './github/city.js';
import { renderGithubLanguages } from './github/languages.js';
import { renderGithubRepo } from './github/repo.js';
import { FULL_WIDTH, HALF_WIDTH } from './utils/layout.js';

// The number of repo cards. The fetcher keeps this number of top repos.
const REPO_CARDS = 6;

// One entry for each card: { name, platform, render(entry, theme) => svg string, or null for no card }.
// `entry` is stats.platforms[platform]. Issue #5 adds the LeetCode cards.
export const CARDS = [
  { name: 'codeforces', platform: 'codeforces', render: (entry, theme) => renderCodeforces(entry, theme, { width: HALF_WIDTH }) },
  { name: 'codeforces-full', platform: 'codeforces', render: (entry, theme) => renderCodeforces(entry, theme, { width: FULL_WIDTH }) },
  { name: 'codechef', platform: 'codechef', render: (entry, theme) => renderCodechef(entry, theme, { width: HALF_WIDTH }) },
  { name: 'codechef-full', platform: 'codechef', render: (entry, theme) => renderCodechef(entry, theme, { width: FULL_WIDTH }) },
  { name: 'github', platform: 'github', render: (entry, theme) => renderGithubCity(entry, theme, { width: HALF_WIDTH }) },
  { name: 'github-full', platform: 'github', render: (entry, theme) => renderGithubCity(entry, theme, { width: FULL_WIDTH }) },
  { name: 'github-languages', platform: 'github', render: (entry, theme) => renderGithubLanguages(entry, theme, { width: HALF_WIDTH }) },
  { name: 'github-languages-full', platform: 'github', render: (entry, theme) => renderGithubLanguages(entry, theme, { width: FULL_WIDTH }) },
  // A user with fewer repos gets fewer repo cards.
  ...Array.from({ length: REPO_CARDS }, (_, index) => ({
    name: `github-repo-${index + 1}`,
    platform: 'github',
    render: (entry, theme) => (entry.data.topRepos[index] ? renderGithubRepo(entry.data.topRepos[index], theme, { width: HALF_WIDTH, index }) : null),
  })),
];
