// A repo card: a small shop at night. The sign has the repo name, the board has the description,
// and the awning has the colour of the main language.

import {
  BOLD,
  circle,
  element,
  END,
  formatNumber,
  group,
  itemAt,
  MIDDLE,
  path,
  pick,
  type PlatformData,
  rect,
  seededRandom,
  text,
  type Theme,
} from '../../../shared/index.ts';
import {
  blurFilter,
  type CardOptions,
  HALF_WIDTH,
  isFullWidth,
  renderCard,
  verticalGradient,
} from '../../utils/index.ts';

type Repo = PlatformData<'github'>['topRepos'][number];

const HEIGHT = 206;
const SEED = 40;
const COLORS = {
  sky: '#141832',
  dark: '#0a0d20',
  street: '#0c0f22',
  wall: '#2a1c2e',
  wood: '#7a4420',
  cloth: '#f4efe4',
  unknownLanguage: '#8d97c4',
  light: '#ffcf70',
};
const SIGN = { board: '#fffaf0', text: '#1a1433' };
const BOARD = { slate: '#1b2a26', text: '#f2f7ee', noText: '#a9b6ae' };
const LANTERN = { rope: '#c3cbf5', paper: '#ff5638', glow: '#ff5c3d', star: '#fff1b8' };
const COUNT_COLOR = '#ffffff';
const INSIDE = { top: '#ffe3a1', bottom: '#f5a552' };
const GOODS = ['#8a3b2a', '#2c5c6e', '#5a3b66', '#a8632a'];
const SHELVES = 2;
const GOODS_ON_SHELF = 6;
const STRIPE = 23;
const NAME_SIZE = { min: 14, max: 23, letterWidth: 0.62 };
// The board with the description.
const BOARD_X = 192;
const BOARD_MARGIN = 246;
const LETTER_WIDTH = 7;
const MAX_LINES = 2;
const LINE_LENGTH = { half: 25, full: 64 };
const SMALL_TEXT = 13;

const ANIMATIONS = {
  lantern:
    '@keyframes sway{from{transform:rotate(-4deg)}to{transform:rotate(4deg)}}' +
    '.lantern{transform-origin:right top;animation:sway 2.8s ease-in-out infinite alternate}',
};

export function renderGithubRepo(
  repo: Repo,
  _theme: Theme,
  { width = HALF_WIDTH, index = 0 }: CardOptions & { readonly index?: number } = {},
): string {
  const color = repo.languageColor ?? COLORS.unknownLanguage;
  const body = [
    rect(0, 0, width, HEIGHT, COLORS.sky),
    rect(0, 0, width, 16, COLORS.dark),
    drawSign(repo.name, width, color),
    drawShop(width, index),
    drawBoard(repo, width, color),
    drawAwning(width, color),
    rect(0, 72, width, 4, COLORS.dark),
    repo.stars > 0 ? drawStarLantern(repo.stars, width) : '',
    rect(0, 187, width, 19, COLORS.street),
    drawStreetLight(55, 46, 6, '.35'),
    drawStreetLight(143, 42, 5, '.28'),
  ].join('');
  const label = `GitHub repository ${repo.name}${repo.description ? `: ${repo.description}` : ''}`;
  const inside = verticalGradient('inside', [
    [0, INSIDE.top],
    [1, INSIDE.bottom],
  ]);
  const defs = inside + blurFilter(9, 80);
  return renderCard({ width, height: HEIGHT, label, defs, body, animations: ANIMATIONS });
}

// Splits a description into lines of a maximum length. When text is left out,
// the last line ends with "…".
export function lines(value: string, length: number, count: number): string[] {
  const result: string[] = [];
  let current = '';
  for (const word of value.trim().split(/\s+/)) {
    const longer = current ? `${current} ${word}` : word;
    if (current && longer.length > length) {
      result.push(current);
      current = word;
    } else {
      current = longer;
    }
  }
  if (current) result.push(current);
  if (result.length <= count) return result;
  const last = itemAt(result, count - 1);
  return [...result.slice(0, count - 1), `${last.slice(0, length - 1).trimEnd()}…`];
}

function drawSign(name: string, width: number, color: string): string {
  // A long name gets a smaller size, so that it fits on the sign.
  const fitting = Math.floor((width - 52) / (name.length * NAME_SIZE.letterWidth));
  const size = Math.max(NAME_SIZE.min, Math.min(NAME_SIZE.max, fitting));
  return (
    rect(10, 14, width - 20, 54, SIGN.board, 'rx="4"') +
    rect(10, 58, width - 20, 10, color) +
    text(26, 46, size, SIGN.text, name, BOLD)
  );
}

// The wall with a door, and a window with goods on shelves. Each repo has different goods.
function drawShop(width: number, index: number): string {
  const random = seededRandom(SEED + index);
  let goods = '';
  for (let shelf = 0; shelf < SHELVES; shelf++) {
    const shelfY = 134 + shelf * 33;
    for (let i = 0; i < GOODS_ON_SHELF; i++) {
      const height = 10 + random() * 13;
      goods += rect(112 + i * 11, shelfY - height, 8, height, pick(random, GOODS));
    }
    goods += rect(106, shelfY, 74, 3, COLORS.wood);
  }
  return (
    rect(0, 89, width, 98, COLORS.wall) +
    rect(14, 89, 82, 98, 'url(#inside)') +
    path('M55 89v98', { stroke: COLORS.wood, 'stroke-width': 4 }) +
    rect(106, 89, 74, 90, 'url(#inside)') +
    goods
  );
}

// The board with the description, the language and the forks.
function drawBoard(repo: Repo, width: number, color: string): string {
  const boardWidth = width - BOARD_MARGIN;
  const length = isFullWidth(width) ? LINE_LENGTH.full : LINE_LENGTH.half;
  const { description } = repo;
  const texts = description ? lines(description, length, MAX_LINES) : ['No description'];
  const textColor = description ? BOARD.text : BOARD.noText;
  const frame = `rx="3" stroke="${COLORS.wood}" stroke-width="4"`;
  return (
    rect(BOARD_X, 100, boardWidth, 79, BOARD.slate, frame) +
    texts.map((line, i) => text(203, 121 + i * 17, SMALL_TEXT, textColor, line)).join('') +
    drawFooter(repo, color, boardWidth)
  );
}

// The language and the forks under the description. The forks show only when there are some
// and they fit.
function drawFooter({ language, forks }: Repo, color: string, boardWidth: number): string {
  const languageText = language
    ? circle(208, 167, 5, color) + text(219, 172, SMALL_TEXT, BOARD.text, language)
    : '';
  const forksLabel = `${formatNumber(forks)} fork${forks === 1 ? '' : 's'}`;
  const used = language ? 27 + language.length * LETTER_WIDTH : 0;
  const fits = used + forksLabel.length * LETTER_WIDTH + 20 <= boardWidth;
  if (forks === 0 || !fits) return languageText;
  const right = BOARD_X + boardWidth - 10;
  return languageText + text(right, 172, SMALL_TEXT, BOARD.text, forksLabel, END);
}

function drawAwning(width: number, color: string): string {
  let awning = '';
  for (let i = 0; i * STRIPE < width; i++) {
    const stripe = `M${i * STRIPE} 74h23v15a11.5 10 0 0 1 -23 0z`;
    awning += path(stripe, { fill: i % 2 ? COLORS.cloth : color });
  }
  return awning;
}

// The red lantern with the number of stars.
function drawStarLantern(stars: number, width: number): string {
  const x = width - 28;
  const lantern = [
    path(`M${x} 92v12`, { stroke: LANTERN.rope }),
    element('ellipse', { cx: x, cy: 130, rx: 21, ry: 26, fill: LANTERN.paper }),
    circle(x, 130, 24, LANTERN.glow, { opacity: '.4', filter: 'url(#blur)' }),
    text(x, 127, 15, LANTERN.star, '★', MIDDLE),
    text(x, 144, 16, COUNT_COLOR, formatNumber(stars), `${MIDDLE} ${BOLD}`),
  ].join('');
  return group({ class: 'lantern' }, lantern);
}

const drawStreetLight = (cx: number, rx: number, ry: number, opacity: string): string =>
  element('ellipse', { cx, cy: 194, rx, ry, fill: COLORS.light, opacity });
