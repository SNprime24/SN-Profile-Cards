// The languages card: a metro line. The length of each section is the share of that language.

import {
  BOLD,
  type CardEntry,
  circle,
  element,
  END,
  group,
  path,
  type PlatformData,
  px,
  rect,
  SEMIBOLD,
  sumOf,
  text,
  type Theme,
} from '../../../shared/index.ts';
import { type CardOptions, HALF_WIDTH, isFullWidth, LEFT, renderCard } from '../../utils/index.ts';

type Language = PlatformData<'github'>['languages'][number];

const HEIGHT = 236;
// Notebooks hold their output in the file, so their size says little about the code.
const IGNORED_LANGUAGES = ['Jupyter Notebook'];
const MAX_LANGUAGES = { half: 4, full: 6 };
const COLUMNS = { half: 2, full: 3 };
const COLORS = {
  ground: '#141832',
  dark: '#0c0f22',
  grid: '#2b3364',
  white: '#fff',
  window: '#1d2452',
  unknownLanguage: '#8d97c4',
};
// The metro line starts and ends at this height, with this space to the edge.
const LINE_Y = 92;
const LINE_INSET = 34;
const LINE_WIDTH = 13;
const LINE_BORDER = 21;
const LIST_Y = 182;
const LIST_ROW = 32;
const GRID_GAP = 48;

const ANIMATIONS = {
  ride:
    '@keyframes ride{from{offset-distance:0%}to{offset-distance:100%}}' +
    '.ride{animation:ride 7s ease-in-out infinite alternate}',
};

export function renderGithubLanguages(
  { data }: CardEntry<'github'>,
  theme: Theme,
  { width = HALF_WIDTH }: CardOptions = {},
): string {
  const size = isFullWidth(width) ? 'full' : 'half';
  const languages = sharesOf(data.languages).slice(0, MAX_LANGUAGES[size]);
  const bends = size === 'full' ? 'H230L280 136H520L570 92' : 'H128L172 136H252L296 92';
  const route = `M${LINE_INSET} ${LINE_Y}${bends}H${width - LINE_INSET}`;
  const border = { fill: 'none', stroke: COLORS.dark, 'stroke-width': LINE_BORDER };
  const body = [
    rect(0, 0, width, HEIGHT, COLORS.ground),
    drawGrid(width),
    rect(0, 156, width, HEIGHT - 156, COLORS.dark),
    rect(0, 0, width, 56, COLORS.dark),
    text(LEFT, 37, 18, theme.text, 'Languages', BOLD),
    path(route, border),
    drawLine(languages, route),
    drawStations(width),
    drawTrain(route),
    drawList(languages, width, COLUMNS[size], theme),
  ].join('');
  const names = languages.map(({ name, percent }) => `${name} ${percent.toFixed(1)}%`);
  const label = `GitHub languages: ${names.join(', ') || 'none'}`;
  return renderCard({ width, height: HEIGHT, label, defs: '', body, animations: ANIMATIONS });
}

// The share of each language, with the ignored languages left out.
function sharesOf(languages: readonly Language[]): Language[] {
  const kept = languages.filter(({ name }) => !IGNORED_LANGUAGES.includes(name));
  const total = sumOf(kept, ({ percent }) => percent) || 1;
  return kept.map((language) => ({
    ...language,
    percent: Math.round((language.percent / total) * 1000) / 10,
  }));
}

const colorOf = (language: Language): string => language.color ?? COLORS.unknownLanguage;

// One coloured section of the line for each language.
function drawLine(languages: readonly Language[], route: string): string {
  let start = 0;
  let line = '';
  for (const language of languages) {
    line += element('path', {
      d: route,
      pathLength: 100,
      fill: 'none',
      stroke: colorOf(language),
      'stroke-width': LINE_WIDTH,
      'stroke-dasharray': `${px(language.percent)} 100`,
      'stroke-dashoffset': px(-start),
    });
    start += language.percent;
  }
  return line;
}

function drawList(
  languages: readonly Language[],
  width: number,
  columns: number,
  theme: Theme,
): string {
  if (languages.length === 0) return text(LEFT, 187, 15, theme.soft, 'No public code yet');
  const columnWidth = (width - 40) / columns;
  return languages
    .map((language, i) => {
      const x = LEFT + (i % columns) * columnWidth;
      const y = LIST_Y + Math.floor(i / columns) * LIST_ROW;
      const percent = `${language.percent.toFixed(1)}%`;
      const ring = { stroke: colorOf(language), 'stroke-width': 5 };
      return (
        circle(x + 8, y - 5, 8.5, COLORS.white, ring) +
        text(x + 27, y, 15, theme.text, language.name, SEMIBOLD) +
        text(x + columnWidth - 24, y, 15, theme.soft, percent, END)
      );
    })
    .join('');
}

// The streets behind the line.
function drawGrid(width: number): string {
  let grid = '';
  for (let i = -6; i < width / GRID_GAP + 6; i++) {
    const x = i * GRID_GAP;
    const streets = `M${x} 0l${HEIGHT} ${HEIGHT}M${x + HEIGHT} 0l-${HEIGHT} ${HEIGHT}`;
    grid += path(streets, { stroke: COLORS.grid, 'stroke-width': 3 });
  }
  return grid;
}

const drawStations = (width: number): string =>
  [LINE_INSET, width - LINE_INSET]
    .map((x) => circle(x, LINE_Y, 9, COLORS.white, { stroke: COLORS.dark, 'stroke-width': 4 }))
    .join('');

function drawTrain(route: string): string {
  const train =
    element('rect', {
      x: -19,
      y: -8,
      width: 38,
      height: 16,
      rx: 5,
      fill: COLORS.white,
      stroke: COLORS.dark,
      'stroke-width': 2,
    }) + path('M-12 -2h6M-3 -2h6M6 -2h6', { stroke: COLORS.window, 'stroke-width': 5 });
  return group({ class: 'ride', style: `offset-path:path('${route}');offset-distance:38%` }, train);
}
