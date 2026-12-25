// The LeetCode contest card: a bamboo grove, with one stalk for each contest.

import {
  type CardEntry,
  formatDate,
  formatNumber,
  type PlatformData,
  type Theme,
} from '../../../shared/index.ts';
import {
  badgeWidth,
  type CardContext,
  type CardOptions,
  drawBadge,
  drawFacts,
  drawOutlineBadge,
  drawRating,
  drawStars,
  drawTitle,
  drawUnrated,
  type Fact,
  HALF_WIDTH,
  LEFT,
  renderCard,
} from '../../utils/index.ts';
import {
  ANIMATIONS,
  createContext,
  DIFFICULTY_COLORS,
  drawFireflies,
  drawHills,
  drawMoon,
  drawSky,
  drawUnit,
  NONE,
  skyDefs,
} from '../shared/index.ts';
import { drawFarBamboo, drawGrove, drawMoss, SHOWN } from './bamboo.ts';

type Contest = PlatformData<'leetcode'>['contest'];
type History = PlatformData<'leetcode'>['history'];

const SEED = 23;
const STARS_HEIGHT = 220;
const BADGE_Y = 97;
const BADGE_SIZE = 18;

export function renderLeetcodeContest(
  { username, data }: CardEntry<'leetcode'>,
  theme: Theme,
  { width = HALF_WIDTH }: CardOptions = {},
): string {
  const { contest, history } = data;
  const ctx = createContext(width, theme, SEED);
  const body = [
    drawSky(ctx),
    drawFarBamboo(ctx),
    drawStars(ctx, { height: STARS_HEIGHT }),
    drawMoon(ctx),
    drawHills(ctx),
    drawMoss(ctx),
    drawGrove(ctx, contest ? history.slice(-SHOWN) : []),
    drawFireflies(ctx, contest?.attended ?? 0),
    drawHeader(ctx, username, contest),
    drawFacts(ctx, factItems(contest, history)),
  ].join('');
  const label = labelOf(contest);
  const parts = { width, height: ctx.height, label, defs: skyDefs(), body };
  return renderCard({ ...parts, animations: ANIMATIONS });
}

function labelOf(contest: Contest): string {
  if (!contest) return 'LeetCode contests: no contests yet';
  const top = topLabel(contest.topPercentage).toLowerCase();
  const rating = formatNumber(contest.rating);
  return `LeetCode contests: rating ${rating}, ${top}, ${contest.attended} contests`;
}

// "Top 4.95%": at most 2 decimals, with no zeros at the end.
const topLabel = (percentage: number): string => `Top ${Number(percentage.toFixed(2))}%`;

// The rating, a badge with the top %, and an outlined badge with the contest badge,
// for example Knight.
function drawHeader(ctx: CardContext, username: string, contest: Contest): string {
  const { theme } = ctx;
  const title = drawTitle(ctx, 'LeetCode contests', username);
  if (!contest) return title + drawUnrated(theme);
  const top = topLabel(contest.topPercentage);
  const look = { color: DIFFICULTY_COLORS.Medium };
  const badgeX = LEFT + 10 + badgeWidth(top, BADGE_SIZE);
  return (
    title +
    drawRating(theme, contest.rating) +
    drawUnit(theme, contest.rating, 'rating') +
    drawBadge(LEFT, BADGE_Y, BADGE_SIZE, look, top, theme) +
    (contest.badge ? drawOutlineBadge(badgeX, BADGE_Y, contest.badge, theme) : '')
  );
}

// The facts use all contests, also the ones that the grove does not show.
function factItems(contest: Contest, history: History): Fact[] {
  if (!contest) return emptyFacts();
  const highestRating = Math.max(...history.map(({ rating }) => rating));
  // A later contest wins a tie for the highest rating.
  const highest = history.findLast(({ rating }) => rating === highestRating);
  const bestRanking = Math.min(...history.map(({ ranking }) => ranking));
  const best = history.find(({ ranking }) => ranking === bestRanking);
  return [
    {
      label: 'Global rank',
      value: `#${formatNumber(contest.globalRanking)}`,
      note: 'by contest rating',
    },
    {
      label: 'Highest rating',
      value: formatNumber(highest?.rating ?? contest.rating),
      note: highest ? formatDate(highest.date) : 'now',
    },
    { label: 'Contests', value: formatNumber(contest.attended), note: contestsNote(history) },
    {
      label: 'Best finish',
      value: best ? `#${formatNumber(best.ranking)}` : NONE,
      note: best ? formatDate(best.date, { withDay: true }) : 'no history yet',
    },
  ];
}

function emptyFacts(): Fact[] {
  const note = 'after the first contest';
  return [
    { label: 'Global rank', value: NONE, note },
    { label: 'Highest rating', value: NONE, note },
    { label: 'Contests', value: '0', note: 'none yet' },
    { label: 'Best finish', value: NONE, note },
  ];
}

function contestsNote(history: History): string {
  if (history.length > SHOWN) return `last ${SHOWN} shown`;
  const first = history[0];
  return first ? `since ${formatDate(first.date)}` : 'rated';
}
