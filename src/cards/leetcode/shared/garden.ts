// The parts that both LeetCode cards share: a garden at night with the moon, hills and fireflies.

import {
  circle,
  type Difficulty,
  element,
  formatNumber,
  group,
  halo,
  path,
  px,
  rect,
  seededRandom,
  text,
  type Theme,
} from '../../../shared/index.ts';
import {
  type CardContext,
  cardHeight,
  createPlacer,
  isFullWidth,
  LEFT,
  verticalGradient,
} from '../../utils/index.ts';

// The LeetCode colours of the difficulties.
export const DIFFICULTY_COLORS: Readonly<Record<Difficulty, string>> = {
  Easy: '#00b8a3',
  Medium: '#ffc01e',
  Hard: '#ef4743',
};
// The plants stand on this line.
export const GROUND = 398;
// The dark outline behind a text over the sky, and over the hills.
export const SKY_HALO = '#0a0e24';
export const HILL_HALO = '#131840';
// The value of a fact that has no data yet.
export const NONE = '–';

const SKY = { top: '#070a1c', middle: '#18204a', bottom: '#2a2a60' };
const HILL = { far: '#1a2050', near: '#131840' };
const MOON = { light: '#fff3c4', crater: '#e9dca8' };
const MOON_Y = 96;
const FIREFLY = { light: '#e8ff8a', body: '#f6ffc4' };
const MAX_FIREFLIES = 40;
// The header has this size, from the top left corner.
const HEADER = { width: 250, height: 140 };
// The widths of a digit and of a comma in the big number.
const DIGIT_WIDTH = 31;
const COMMA_WIDTH = 13;

// The values that each drawing step of a card uses. The header takes its place first.
export function createContext(width: number, theme: Theme, seed: number): CardContext {
  const full = isFullWidth(width);
  const placer = createPlacer(width);
  placer.reserve({ x: 14, y: 10, width: 150, height: 120 });
  return { width, full, height: cardHeight(full), theme, random: seededRandom(seed), placer };
}

export const drawSky = ({ width, height }: CardContext): string =>
  rect(0, 0, width, height, 'url(#sky)');

export const skyDefs = (): string =>
  verticalGradient('sky', [
    [0, SKY.top],
    [0.45, SKY.middle],
    [0.8, SKY.bottom],
  ]);

export function drawMoon({ width, full }: CardContext): string {
  const x = full ? width * 0.9 : width - 62;
  return (
    circle(x, MOON_Y, 46, MOON.light, { opacity: '.03' }) +
    circle(x, MOON_Y, 32, MOON.light, { opacity: '.05' }) +
    circle(x, MOON_Y, 22, MOON.light) +
    circle(x + 7, MOON_Y - 5, 5, MOON.crater) +
    circle(x - 8, MOON_Y + 7, 3, MOON.crater)
  );
}

// 2 rows of low hills behind the garden.
export function drawHills({ width }: CardContext): string {
  const hill = (y: number, height: number, fill: string) => {
    const line = [
      `M0 ${y}Q${px(width * 0.2)} ${y - height} ${px(width * 0.42)} ${px(y - height * 0.4)}`,
      `T${px(width * 0.8)} ${px(y - height * 0.7)}`,
      `T${width} ${px(y - height * 0.2)}`,
    ].join('');
    return path(`${line}V${GROUND}H0Z`, { fill });
  };
  return hill(GROUND - 46, 40, HILL.far) + hill(GROUND - 16, 30, HILL.near);
}

// One firefly for each contest, up to 40. They stay out of the header.
export function drawFireflies({ width, full, random }: CardContext, count: number): string {
  const top = full ? 60 : 150;
  let flies = '';
  for (let i = 0; i < Math.min(count, MAX_FIREFLIES); i++) {
    let x: number;
    let y: number;
    do {
      x = 16 + random() * (width - 32);
      y = top + random() * (GROUND - 20 - top);
    } while (x < HEADER.width && y < HEADER.height);
    const look = { class: 'fly', style: `animation-delay:${px(random() * 5)}s` };
    const fly =
      element('circle', { r: 6, fill: FIREFLY.light, opacity: '.22' }) +
      element('circle', { r: 1.8, fill: FIREFLY.body });
    flies += group({ transform: `translate(${px(x)} ${px(y)})` }, group(look, fly));
  }
  return flies;
}

// The unit after the big number, for example "solved" after "600".
export function drawUnit(theme: Theme, value: number, unit: string): string {
  const big = formatNumber(value);
  const digits = big.replace(/\D/g, '').length;
  const x = LEFT + 8 + digits * DIGIT_WIDTH + (big.length - digits) * COMMA_WIDTH;
  return text(x, 85, 16, theme.soft, unit, halo(SKY_HALO));
}

// A small label at the foot of the scene, above the facts panel.
export const footLabel = (theme: Theme, content: string): string =>
  text(LEFT, GROUND - 8, 13, theme.soft, content, halo(HILL_HALO));
