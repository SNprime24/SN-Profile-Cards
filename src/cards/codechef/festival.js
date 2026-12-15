// The festival above the chart: the poles, the rope with 7 lanterns, and the fireworks.

import { MIDDLE, px, rect, seededRandom, text } from '../../svg.js';
import { POLE_INSET, POLE_TOP, SKY_BOTTOM, STREET_Y } from './layout.js';
import { STARS } from './stars.js';
import { FIREWORK_COLORS, firework } from '../utils/sky.js';

const LANTERNS = 7;
const UNLIT = '#2a3160';

export function drawPoles({ width }) {
  return [POLE_INSET, width - POLE_INSET].map((x) => rect(x - 3, POLE_TOP, 6, STREET_Y - POLE_TOP, '#3b2b35') + rect(x - 3, POLE_TOP, 2, STREET_Y - POLE_TOP, '#5a4350') +
    rect(x - 6, POLE_TOP - 4, 12, 5, '#2a1f28', 'rx="1.5"') + `<circle cx="${px(x)}" cy="${POLE_TOP - 9}" r="12" fill="#ffcf70" opacity=".35" filter="url(#blur)"/><circle cx="${px(x)}" cy="${POLE_TOP - 9}" r="4.5" fill="#ffe7b0"/>`).join('');
}

// The rope hangs from the top of one pole to the top of the other pole.
function rope({ width }) {
  const [left, right] = [POLE_INSET, width - POLE_INSET];
  const start = left + 32;
  const gap = (right - 32 - start) / (LANTERNS - 1);
  return { start, gap, left, right, y: (x) => POLE_TOP + 4 + Math.sin(((x - left) / (right - left)) * Math.PI) * 24 };
}

export function lanternSpots(ctx) {
  const { start, gap, y } = rope(ctx);
  return Array.from({ length: LANTERNS }, (_, i) => ({ x: start + i * gap, y: y(start + i * gap) }));
}

// 7 lanterns on the rope. One is lit for each star, in the colour of that star.
export function drawLanterns(ctx) {
  const { data } = ctx;
  const { left, right, y: ropeY } = rope(ctx);
  let lanterns = '';
  for (const [i, { x, y }] of lanternSpots(ctx).entries()) {
    const lit = i < data.stars;
    const color = lit ? STARS[i].color : UNLIT;
    const glow = lit ? `<circle cx="${px(x)}" cy="${px(y + 26)}" r="24" fill="${color}" opacity=".45" filter="url(#blur)"/>` : '';
    lanterns += `<g class="lantern" style="transform-origin:${px(x)}px ${px(y)}px;animation-delay:${px(-i * 0.5)}s">${glow}` +
      `<path d="M${px(x)} ${px(y)}v8" stroke="#8d97c4"/>${rect(x - 7, y + 7, 14, 4, '#0a0d20')}` +
      `<ellipse cx="${px(x)}" cy="${px(y + 26)}" rx="14.5" ry="16" fill="${color}"/>` +
      `<path d="M${px(x - 13)} ${px(y + 20)}h26M${px(x - 14)} ${px(y + 26)}h28M${px(x - 13)} ${px(y + 32)}h26" stroke="#0a0d20" stroke-opacity=".3"/>` +
      `${rect(x - 7, y + 41, 14, 4, '#0a0d20')}${text(x, y + 32, 16, lit ? '#fff8e0' : '#4b5696', '★', MIDDLE)}</g>`;
  }
  const line = [];
  for (let x = left; x < right; x += 8) line.push(`${px(x)} ${px(ropeY(x))}`);
  line.push(`${px(right)} ${px(ropeY(right))}`);
  return `<path d="M${line.join('L')}" fill="none" stroke="#8d97c4" stroke-width="1.5"/>${lanterns}`;
}

// Fireworks in mixed colours, on every card. A higher star level adds more fireworks.
export function drawFireworks({ data, width, full, placer }) {
  // Each star level has its own layout of fireworks.
  const random = seededRandom(23 + data.stars * 7);
  const count = (full ? 9 : 6) + data.stars;
  let fireworks = '';
  for (let tries = 0, placed = 0; placed < count && tries < 400; tries++) {
    // The size gets smaller when the sky is full.
    const size = 11 + random() * Math.max(4, 17 - tries / 25);
    const x = size + random() * (width - 2 * size);
    const y = 20 + size + random() * (SKY_BOTTOM - 20 - 2 * size);
    const box = { x: x - size * 0.75, y: y - size * 0.75, width: size * 1.5, height: size * 1.5 };
    if (!placer.isFree(box)) continue;
    placer.reserve(box);
    const colors = [FIREWORK_COLORS[Math.floor(random() * FIREWORK_COLORS.length)], FIREWORK_COLORS[Math.floor(random() * FIREWORK_COLORS.length)]];
    fireworks += firework(x, y, size, colors, placed % 3, px((placed * 0.61) % 4.2));
    placed++;
  }
  return fireworks;
}
