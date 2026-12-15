// A repo card: a small shop at night. The sign has the repo name, the board has the description,
// and the awning has the colour of the main language.

import { BOLD, formatNumber, MIDDLE, rect, seededRandom, text } from '../../../svg.js';
import { blurFilter, renderCard, verticalGradient } from '../../utils/card.js';
import { HALF_WIDTH } from '../../utils/layout.js';

const HEIGHT = 206;
const ANIMATIONS = {
  lantern: '@keyframes sway{from{transform:rotate(-4deg)}to{transform:rotate(4deg)}}.lantern{transform-origin:right top;animation:sway 2.8s ease-in-out infinite alternate}',
};

// Splits a description into lines of a maximum length. When text is left out, the last line ends with "…".
export function lines(value, length, count) {
  const result = [];
  let current = '';
  for (const word of value.trim().split(/\s+/)) {
    if (current && `${current} ${word}`.length > length) {
      result.push(current);
      current = word;
    } else {
      current = current ? `${current} ${word}` : word;
    }
  }
  if (current) result.push(current);
  if (result.length <= count) return result;
  const kept = result.slice(0, count);
  kept[count - 1] = `${kept[count - 1].slice(0, length - 1).trimEnd()}…`;
  return kept;
}

// The language and the forks under the description. The forks show only when there are some and they fit.
function footer(repo, color, boardWidth) {
  const language = repo.language ? `<circle cx="208" cy="167" r="5" fill="${color}"/>` + text(219, 172, 13, '#f2f7ee', repo.language) : '';
  const forks = `${formatNumber(repo.forks)} fork${repo.forks === 1 ? '' : 's'}`;
  const used = repo.language ? 27 + repo.language.length * 7 : 0;
  const fits = used + forks.length * 7 + 20 <= boardWidth;
  return language + (repo.forks > 0 && fits ? text(192 + boardWidth - 10, 172, 13, '#f2f7ee', forks, 'text-anchor="end"') : '');
}

// A long name gets a smaller size, so that it fits on the sign.
const nameSize = (name, width) => Math.max(14, Math.min(23, Math.floor((width - 52) / (name.length * 0.62))));

export function renderGithubRepo(repo, theme, { width = HALF_WIDTH, index = 0 } = {}) {
  const color = repo.languageColor ?? '#8d97c4';
  const random = seededRandom(40 + index);
  let awning = '';
  for (let i = 0; i * 23 < width; i++) awning += `<path d="M${i * 23} 74h23v15a11.5 10 0 0 1 -23 0z" fill="${i % 2 ? '#f4efe4' : color}"/>`;
  let goods = '';
  for (let shelf = 0; shelf < 2; shelf++) {
    for (let i = 0; i < 6; i++) {
      const h = 10 + random() * 13;
      goods += rect(112 + i * 11, 134 + shelf * 33 - h, 8, h, ['#8a3b2a', '#2c5c6e', '#5a3b66', '#a8632a'][Math.floor(random() * 4)]);
    }
    goods += rect(106, 134 + shelf * 33, 74, 3, '#7a4420');
  }
  const description = repo.description ? lines(repo.description, width > 600 ? 64 : 25, 2) : ['No description'];
  const boardWidth = width - 246;
  const stars = repo.stars > 0
    ? `<g class="lantern"><path d="M${width - 28} 92v12" stroke="#c3cbf5"/><ellipse cx="${width - 28}" cy="130" rx="21" ry="26" fill="#ff5638"/><circle cx="${width - 28}" cy="130" r="24" fill="#ff5c3d" opacity=".4" filter="url(#blur)"/>` +
      `${text(width - 28, 127, 15, '#fff1b8', '★', MIDDLE)}${text(width - 28, 144, 16, '#ffffff', formatNumber(repo.stars), `${MIDDLE} ${BOLD}`)}</g>`
    : '';
  const body = rect(0, 0, width, HEIGHT, '#141832') + rect(0, 0, width, 16, '#0a0d20') +
    rect(10, 14, width - 20, 54, '#fffaf0', 'rx="4"') + rect(10, 58, width - 20, 10, color) + text(26, 46, nameSize(repo.name, width), '#1a1433', repo.name, BOLD) +
    rect(0, 89, width, 98, '#2a1c2e') + rect(14, 89, 82, 98, 'url(#inside)') + '<path d="M55 89v98" stroke="#7a4420" stroke-width="4"/>' + rect(106, 89, 74, 90, 'url(#inside)') + goods +
    rect(192, 100, boardWidth, 79, '#1b2a26', 'rx="3" stroke="#7a4420" stroke-width="4"') +
    description.map((line, i) => text(203, 121 + i * 17, 13, repo.description ? '#f2f7ee' : '#a9b6ae', line)).join('') +
    footer(repo, color, boardWidth) +
    awning + rect(0, 72, width, 4, '#0a0d20') + stars + rect(0, 187, width, 19, '#0c0f22') +
    '<ellipse cx="55" cy="194" rx="46" ry="6" fill="#ffcf70" opacity=".35"/><ellipse cx="143" cy="194" rx="42" ry="5" fill="#ffcf70" opacity=".28"/>';
  const label = `GitHub repository ${repo.name}${repo.description ? `: ${repo.description}` : ''}`;
  return renderCard({ width, height: HEIGHT, label, defs: verticalGradient('inside', ['#ffe3a1', '#f5a552'], [0, 1]) + blurFilter(9, { x: '-80%', y: '-80%', width: '260%', height: '260%' }), body, animations: ANIMATIONS });
}
