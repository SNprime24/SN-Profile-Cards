// The night sky of the city card: the moon, the shooting stars, the fireworks and the kites.

import { BOLD, formatNumber, MIDDLE, px, seededRandom, text } from '../../../svg.js';
import { FIREWORK_COLORS, firework, meteor, meteorEnd } from '../../utils/sky.js';

// The moon shows the current streak.
export function drawMoon({ data, width, full, placer }) {
  const [x, y, r] = [width - (full ? 120 : 76), full ? 96 : 92, full ? 40 : 34];
  placer.reserve({ x: x - r, y: y - r, width: r * 2, height: r * 2 });
  const streak = data.contributions.currentStreak.length;
  return `<circle cx="${px(x)}" cy="${y}" r="${r + 16}" fill="#f3dfa0" opacity=".3" filter="url(#blur)"/><circle cx="${px(x)}" cy="${y}" r="${r}" fill="#fbf0c8"/>` +
    `<circle cx="${px(x - r * 0.45)}" cy="${px(y - r * 0.4)}" r="${px(r * 0.15)}" fill="#e6cf8c" opacity=".6"/><circle cx="${px(x + r * 0.5)}" cy="${px(y + r * 0.55)}" r="${px(r * 0.18)}" fill="#e6cf8c" opacity=".6"/>` +
    text(x, y + 6, full ? 32 : 28, '#2a2140', formatNumber(streak), `${MIDDLE} ${BOLD}`) + text(x, y + (full ? 24 : 21), 12, '#4a3a5c', 'day streak', `${MIDDLE} font-weight="600"`);
}

// Shooting stars in the open sky, clear of the title and the moon. Each one moves in a different direction.
const METEOR_DIRECTIONS = [{ angle: 0, flip: false }, { angle: 8, flip: true }, { angle: 18, flip: false }];

export function drawMeteors({ width, full, placer }) {
  const random = seededRandom(43);
  const count = full ? 3 : 2;
  const starts = [];
  for (let tries = 0; starts.length < count && tries < 300; tries++) {
    // On the half-width card the title fills the top, so the shooting stars can start lower.
    const direction = METEOR_DIRECTIONS[starts.length % METEOR_DIRECTIONS.length];
    const [endX, endY] = meteorEnd(direction);
    const [x, y] = [20 + random() * (width - 40), 14 + random() * (full ? 100 : 136)];
    const box = { x: x + Math.min(0, endX) - 4, y: y - 4, width: Math.abs(endX) + 8, height: endY + 8 };
    if (box.x < 8 || box.x + box.width > width - 8 || !placer.isFree(box)) continue;
    // Each shooting star starts away from the others.
    if (starts.some(([otherX, otherY]) => Math.abs(otherX - x) < 90 && Math.abs(otherY - y) < 40)) continue;
    starts.push([x, y, direction]);
  }
  return starts.map(([x, y, direction], i) => meteor(x, y, px(i * 3 + 1.5), direction)).join('');
}

// Fireworks in mixed colours, above the monuments.
const FIREWORKS_BOTTOM = 172;

export function drawFireworks({ width, full, placer }) {
  const random = seededRandom(47);
  const count = full ? 7 : 4;
  let fireworks = '';
  for (let tries = 0, placed = 0; placed < count && tries < 400; tries++) {
    const size = 10 + random() * 12;
    const x = size + random() * (width - 2 * size);
    const y = 24 + size + random() * (FIREWORKS_BOTTOM - 24 - 2 * size);
    // The box is a little larger than the firework, so that the sparks do not touch the moon or the text.
    const box = { x: x - size - 4, y: y - size - 4, width: size * 2 + 8, height: size * 2 + 8 };
    if (!placer.isFree(box)) continue;
    placer.reserve(box);
    const colors = [FIREWORK_COLORS[Math.floor(random() * FIREWORK_COLORS.length)], FIREWORK_COLORS[Math.floor(random() * FIREWORK_COLORS.length)]];
    fireworks += firework(x, y, size, colors, placed % 3, px((placed * 0.61) % 4.2));
    placed++;
  }
  return fireworks;
}

// Kites with tails, in festival colours. They keep clear of the title and the moon.
const KITE_COLORS = [['#ff9933', '#ffffff'], ['#e0245e', '#ffd166'], ['#2f9e44', '#ffffff'], ['#4263eb', '#ff9933'], ['#ffd43b', '#e03131']];

export function drawKites({ width, full, placer }) {
  const random = seededRandom(31);
  const count = full ? 5 : 3;
  let kites = '';
  for (let tries = 0, placed = 0; placed < count && tries < 300; tries++) {
    const size = 11 + random() * 6;
    const [x, y] = [30 + random() * (width - 60), 40 + random() * 150];
    const box = { x: x - size - 6, y: y - size - 6, width: size * 2 + 12, height: size * 2 + 50 };
    if (!placer.isFree(box)) continue;
    placer.reserve(box);
    const [main, second] = KITE_COLORS[placed % KITE_COLORS.length];
    const tail = `M${px(x)} ${px(y + size)}c-6 10 6 18 -2 28c-5 6 2 12 -3 18`;
    kites += `<g class="kite" style="transform-origin:${px(x)}px ${px(y)}px;animation-delay:${px(-placed * 0.9)}s">` +
      `<path d="${tail}" fill="none" stroke="${second}" stroke-width="1.2" opacity=".8"/>` +
      `<path d="M${px(x)} ${px(y - size)}L${px(x + size * 0.8)} ${px(y)}L${px(x)} ${px(y + size)}L${px(x - size * 0.8)} ${px(y)}z" fill="${main}"/>` +
      `<path d="M${px(x)} ${px(y - size)}L${px(x + size * 0.8)} ${px(y)}L${px(x)} ${px(y)}z" fill="${second}" opacity=".85"/>` +
      `<path d="M${px(x)} ${px(y - size)}V${px(y + size)}M${px(x - size * 0.8)} ${px(y)}H${px(x + size * 0.8)}" stroke="#2a2140" stroke-width=".8" opacity=".6"/></g>`;
    placed++;
  }
  return kites;
}
