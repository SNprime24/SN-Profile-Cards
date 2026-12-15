// The languages card: a metro line. The length of each coloured section is the share of that language.

import { BOLD, END, px, rect, text } from '../../../svg.js';
import { renderCard } from '../../utils/card.js';
import { HALF_WIDTH, isFullWidth } from '../../utils/layout.js';

const HEIGHT = 236;
// Notebooks hold their output in the file, so their size says little about the code.
export const IGNORED_LANGUAGES = ['Jupyter Notebook'];

const ANIMATIONS = {
  ride: '@keyframes ride{from{offset-distance:0%}to{offset-distance:100%}}.ride{animation:ride 7s ease-in-out infinite alternate}',
};

export function renderGithubLanguages(entry, theme, { width = HALF_WIDTH } = {}) {
  const full = isFullWidth(width);
  const languages = shares(entry.data.languages).slice(0, full ? 6 : 4);
  const route = full ? `M34 92H230L280 136H520L570 92H${width - 34}` : `M34 92H128L172 136H252L296 92H${width - 34}`;
  let start = 0;
  let line = '';
  let list = '';
  const columns = full ? 3 : 2;
  const columnWidth = (width - 40) / columns;
  languages.forEach((language, i) => {
    const color = language.color ?? '#8d97c4';
    line += `<path d="${route}" pathLength="100" fill="none" stroke="${color}" stroke-width="13" stroke-dasharray="${px(language.percent)} 100" stroke-dashoffset="${px(-start)}"/>`;
    start += language.percent;
    const [x, y] = [24 + (i % columns) * columnWidth, 182 + Math.floor(i / columns) * 32];
    list += `<circle cx="${px(x + 8)}" cy="${y - 5}" r="8.5" fill="#fff" stroke="${color}" stroke-width="5"/>` +
      text(x + 27, y, 15, theme.text, language.name, 'font-weight="600"') + text(x + columnWidth - 24, y, 15, theme.soft, `${language.percent.toFixed(1)}%`, END);
  });
  if (languages.length === 0) list = text(24, 187, 15, theme.soft, 'No public code yet');
  let grid = '';
  for (let i = -6; i < width / 48 + 6; i++) grid += `<path d="M${i * 48} 0l${HEIGHT} ${HEIGHT}M${i * 48 + HEIGHT} 0l-${HEIGHT} ${HEIGHT}" stroke="#2b3364" stroke-width="3"/>`;
  const train = '<rect x="-19" y="-8" width="38" height="16" rx="5" fill="#fff" stroke="#0c0f22" stroke-width="2"/><path d="M-12 -2h6M-3 -2h6M6 -2h6" stroke="#1d2452" stroke-width="5"/>';
  const ends = [[34, 92], [width - 34, 92]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#fff" stroke="#0c0f22" stroke-width="4"/>`).join('');
  const body = rect(0, 0, width, HEIGHT, '#141832') + grid + rect(0, 156, width, HEIGHT - 156, '#0c0f22') + rect(0, 0, width, 56, '#0c0f22') +
    text(24, 37, 18, theme.text, 'Languages', BOLD) + `<path d="${route}" fill="none" stroke="#0c0f22" stroke-width="21"/>` + line + ends +
    `<g class="ride" style="offset-path:path('${route}');offset-distance:38%">${train}</g>` + list;
  const label = `GitHub languages: ${languages.map((l) => `${l.name} ${l.percent.toFixed(1)}%`).join(', ') || 'none'}`;
  return renderCard({ width, height: HEIGHT, label, defs: '', body, animations: ANIMATIONS });
}

// The share of each language, with the ignored languages left out.
function shares(languages) {
  const kept = languages.filter((l) => !IGNORED_LANGUAGES.includes(l.name));
  const total = kept.reduce((sum, l) => sum + l.percent, 0) || 1;
  return kept.map((l) => ({ ...l, percent: Math.round((l.percent / total) * 1000) / 10 }));
}
