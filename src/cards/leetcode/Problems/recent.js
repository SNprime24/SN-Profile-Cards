// The recently solved list of the full-width problems card.

import { formatDate, halo, MIDDLE, rect, text } from '../../../svg.js';
import { DIFFICULTY_COLORS, SKY_HALO } from '../shared/index.js';

// The list shows this number of problems.
const RECENT = 5;
// The space for a title between the difficulty tag and the day, in pixels.
const TITLE_SPACE = 204;
const TAGS = { Easy: 'Easy', Medium: 'Med.', Hard: 'Hard' };

// The last problems that the user solved, with the difficulty and the day.
export function drawRecent(theme, recent) {
  const [x, width, top, rowHeight] = [24, 340, 166, 40];
  let list = text(x, 154, 14, theme.muted, 'Recently solved', `font-weight="700" ${halo(SKY_HALO)}`);
  if (recent.length === 0) return list + text(x, top + 24, 14, theme.soft, 'No problems solved yet', halo(SKY_HALO));
  recent.slice(0, RECENT).forEach((problem, i) => {
    const y = top + i * rowHeight;
    const day = formatDate(problem.date.slice(0, 10), { withDay: true }).replace(/ \d+$/, '');
    list += rect(x, y, width, rowHeight - 6, theme.panel, 'rx="8" opacity=".72"') +
      rect(x + 8, y + 8, 46, 18, DIFFICULTY_COLORS[problem.difficulty], 'rx="4"') +
      text(x + 31, y + 21.5, 13, theme.ink, TAGS[problem.difficulty], `${MIDDLE} font-weight="800"`) +
      text(x + 64, y + 22, 14, theme.text, fitTitle(problem.title), 'font-weight="600"') +
      text(x + width - 10, y + 22, 13, theme.muted, day, 'text-anchor="end"');
  });
  return list;
}

// An estimate of the width of a letter at 14 px, semibold. Wide capitals take more space than narrow letters.
const letterWidth = (c) => (/[MWmw]/.test(c) ? 12 : /[A-Z]/.test(c) ? 9.5 : /[iljtfr.,'’ ()-]/.test(c) ? 4.5 : 7.6);
const textWidth = (value) => [...value].reduce((sum, c) => sum + letterWidth(c), 0);

// A title that is too long ends with "…".
export function fitTitle(title) {
  if (textWidth(title) <= TITLE_SPACE) return title;
  let cut = title;
  while (cut.length > 1 && textWidth(`${cut}…`) > TITLE_SPACE) cut = cut.slice(0, -1);
  return `${cut.trimEnd()}…`;
}
