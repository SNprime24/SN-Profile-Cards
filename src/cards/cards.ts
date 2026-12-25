// The list of all cards, and the platform that each card needs.

import {
  type CardEntry,
  type CardSettings,
  type Platform,
  type PlatformEntry,
  type Theme,
  VIEWS,
} from '../shared/index.ts';
import { renderCodechef } from './codechef/index.ts';
import { renderCodeforces } from './codeforces/index.ts';
import { renderGithubCity, renderGithubLanguages, renderGithubRepo } from './github/index.ts';
import { renderLeetcode, renderLeetcodeContest } from './leetcode/index.ts';
import { type CardOptions, FULL_WIDTH, HALF_WIDTH } from './utils/index.ts';

export interface CardOf<P extends Platform> {
  // The name of the file, with no `.svg`.
  readonly name: string;
  readonly platform: P;
  // Returns the SVG, or null for no card.
  render(entry: PlatformEntry<P>, theme: Theme, settings: CardSettings): string | null;
}
export type Card = { [P in Platform]: CardOf<P> }[Platform];

// The number of repo cards. The fetcher keeps this number of top repos.
const REPO_CARDS = 6;

const WIDTHS = [
  { suffix: '', width: HALF_WIDTH },
  { suffix: '-full', width: FULL_WIDTH },
];

// One card for each width.
function bothWidths<P extends Platform>(
  name: string,
  platform: P,
  render: (
    entry: CardEntry<P>,
    theme: Theme,
    options: CardOptions,
    settings: CardSettings,
  ) => string,
): CardOf<P>[] {
  return WIDTHS.map(({ suffix, width }) => ({
    name: `${name}${suffix}`,
    platform,
    render: (entry, theme, settings) => render(entry, theme, { width }, settings),
  }));
}

// The main city card: all the views in turn with autoSwitch, or else the first view.
const cityViews = ({ github }: CardSettings) =>
  github.autoSwitch ? github.cityViews : github.cityViews.slice(0, 1);

const repoCard = (index: number): CardOf<'github'> => ({
  name: `github-repo-${index + 1}`,
  platform: 'github',
  // A user with fewer repos gets fewer repo cards.
  render({ data }, theme) {
    const repo = data.topRepos[index];
    return repo ? renderGithubRepo(repo, theme, { width: HALF_WIDTH, index }) : null;
  },
});

export const CARDS: readonly Card[] = [
  ...bothWidths('leetcode', 'leetcode', renderLeetcode),
  ...bothWidths('leetcode-contest', 'leetcode', renderLeetcodeContest),
  ...bothWidths('codeforces', 'codeforces', renderCodeforces),
  ...bothWidths('codechef', 'codechef', renderCodechef),
  ...bothWidths('github', 'github', (entry, theme, options, settings) =>
    renderGithubCity(entry, theme, { ...options, views: cityViews(settings) }),
  ),
  // One city card for each view, so that a README can show one view only.
  ...VIEWS.flatMap((view) =>
    bothWidths(`github-${view}`, 'github', (entry, theme, options) =>
      renderGithubCity(entry, theme, { ...options, views: [view] }),
    ),
  ),
  ...bothWidths('github-languages', 'github', renderGithubLanguages),
  ...Array.from({ length: REPO_CARDS }, (_, index) => repoCard(index)),
];
