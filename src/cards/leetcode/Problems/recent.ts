// The recently solved list of the full-width problems card.

import {
  type Difficulty,
  END,
  halo,
  MIDDLE,
  monthName,
  type PlatformData,
  rect,
  SEMIBOLD,
  text,
  type Theme,
} from '../../../shared/index.ts';
import { DIFFICULTY_COLORS, SKY_HALO } from '../shared/index.ts';

type Recent = PlatformData<'leetcode'>['recent'];

// The list shows this number of problems.
const RECENT = 5;
const LIST = { x: 24, width: 340, top: 166, rowHeight: 40 };
// The space for a title between the difficulty tag and the day, in pixels.
const TITLE_SPACE = 204;
const TAGS: Readonly<Record<Difficulty, string>> = { Easy: 'Easy', Medium: 'Med.', Hard: 'Hard' };

// The last problems that the user solved, with the difficulty and the day.
export function drawRecent(theme: Theme, recent: Recent): string {
  const { x, top } = LIST;
  const outline = halo(SKY_HALO);
  const title = text(x, 154, 14, theme.muted, 'Recently solved', `font-weight="700" ${outline}`);
  if (recent.length === 0) {
    return title + text(x, top + 24, 14, theme.soft, 'No problems solved yet', outline);
  }
  const rows = recent.slice(0, RECENT).map((problem, i) => drawRow(theme, problem, i));
  return title + rows.join('');
}

function drawRow(theme: Theme, problem: Recent[number], index: number): string {
  const { x, width, top, rowHeight } = LIST;
  const y = top + index * rowHeight;
  const { title, difficulty, date } = problem;
  const day = `${Number(date.slice(8, 10))} ${monthName(date)}`;
  const tagLook = `${MIDDLE} font-weight="800"`;
  return [
    rect(x, y, width, rowHeight - 6, theme.panel, 'rx="8" opacity=".72"'),
    rect(x + 8, y + 8, 46, 18, DIFFICULTY_COLORS[difficulty], 'rx="4"'),
    text(x + 31, y + 21.5, 13, theme.ink, TAGS[difficulty], tagLook),
    text(x + 64, y + 22, 14, theme.text, fitTitle(title), SEMIBOLD),
    text(x + width - 10, y + 22, 13, theme.muted, day, END),
  ].join('');
}

// An estimate of the width of each letter at 14 px, semibold.
// The first pattern that matches counts.
const LETTER_WIDTHS: readonly (readonly [pattern: RegExp, width: number])[] = [
  [/[MWmw]/, 12],
  [/[A-Z]/, 9.5],
  [/[iljtfr.,'’ ()-]/, 4.5],
];
const NORMAL_LETTER = 7.6;

const letterWidth = (letter: string): number =>
  LETTER_WIDTHS.find(([pattern]) => pattern.test(letter))?.[1] ?? NORMAL_LETTER;
const textWidth = (value: string): number =>
  Array.from(value).reduce((sum, letter) => sum + letterWidth(letter), 0);

// A title that is too long ends with "…".
export function fitTitle(title: string): string {
  if (textWidth(title) <= TITLE_SPACE) return title;
  let cut = title;
  while (cut.length > 1 && textWidth(`${cut}…`) > TITLE_SPACE) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}
