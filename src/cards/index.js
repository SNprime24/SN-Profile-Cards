import { renderCodechef } from './codechef/index.js';
import { renderCodeforces } from './codeforces/index.js';
import { FULL_WIDTH, HALF_WIDTH } from './utils/layout.js';

// One entry for each card: { name, platform, render(entry, theme) => svg string }.
// `entry` is stats.platforms[platform]. Issues #5 and #6 add the other cards.
export const CARDS = [
  { name: 'codeforces', platform: 'codeforces', render: (entry, theme) => renderCodeforces(entry, theme, { width: HALF_WIDTH }) },
  { name: 'codeforces-full', platform: 'codeforces', render: (entry, theme) => renderCodeforces(entry, theme, { width: FULL_WIDTH }) },
  { name: 'codechef', platform: 'codechef', render: (entry, theme) => renderCodechef(entry, theme, { width: HALF_WIDTH }) },
  { name: 'codechef-full', platform: 'codechef', render: (entry, theme) => renderCodechef(entry, theme, { width: FULL_WIDTH }) },
];
