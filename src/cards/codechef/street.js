// The street at the foot of the card: food stalls of different sizes and a walking crowd.

import { px, rect, seededRandom } from '../../svg.js';
import { PANEL_Y } from '../utils/layout.js';
import { stringBottom } from './chart.js';
import { POLE_INSET, STREET_Y } from './layout.js';

const AWNINGS = ['#d0505a', '#3f78c4', '#d0962f', '#3a9a6a', '#9a5ac4'];
const MIN_STALL = 14;

// A stall is always lower than the bulb string above it, and it keeps clear of the labels.
export function drawStalls(ctx) {
  const { width, theme, placer } = ctx;
  // Each user gets their own street.
  const random = seededRandom(5 + ctx.data.history.length * 3 + ctx.data.stars);
  let scene = `<path d="M0 ${PANEL_Y}V${STREET_Y - 4}H${width}V${PANEL_Y}z" fill="${theme.ground}"/>`;
  for (let x = POLE_INSET + 8; x < width - POLE_INSET - 30;) {
    const stallWidth = Math.min(30 + random() * 36, width - POLE_INSET - 8 - x);
    const wanted = 18 + random() * 38;
    const style = Math.floor(random() * 3);
    const awning = AWNINGS[Math.floor(random() * AWNINGS.length)];
    let top = Math.max(STREET_Y - wanted, stringBottom(ctx, x - 4, x + stallWidth + 4));
    while (top < STREET_Y - MIN_STALL && !placer.isFree({ x: x - 4, y: top - 6, width: stallWidth + 8, height: STREET_Y - top + 6 })) top += 4;
    if (STREET_Y - top >= MIN_STALL) scene += stall(x, top, stallWidth, style, awning);
    x += stallWidth + 5 + random() * 12;
  }
  return scene;
}

// 3 kinds of stall: a striped awning, a tiled roof with a curtain, and a small cart on wheels.
function stall(x, top, width, style, awning) {
  const height = STREET_Y - top;
  const middle = x + width / 2;
  const light = `<ellipse cx="${px(middle)}" cy="${STREET_Y + 2}" rx="${px(width * 0.62)}" ry="10" fill="#ffb45c" opacity=".26" filter="url(#blur)"/>`;
  const body = rect(x, top + 6, width, height - 6, '#2a1c2e');
  const window = height > 30 ? rect(x + 4, top + 12, width - 8, Math.max(6, height - 22), '#f5b45a', 'opacity=".85"') : rect(x + 4, top + 9, width - 8, height - 12, '#f5b45a', 'opacity=".85"');
  if (style === 0) {
    const stripes = Math.max(3, Math.round(width / 11));
    const stripe = (width + 8) / stripes;
    let cloth = '';
    for (let k = 0; k < stripes; k++) {
      cloth += `<path d="M${px(x - 4 + k * stripe)} ${px(top)}h${px(stripe)}v9a${px(stripe / 2)} 4 0 0 1 ${px(-stripe)} 0z" fill="${k % 2 ? '#f4efe4' : awning}"/>`;
    }
    return light + body + window + cloth;
  }
  if (style === 1) {
    const roof = `<path d="M${px(x - 6)} ${px(top + 8)}L${px(middle)} ${px(top - 6)}L${px(x + width + 6)} ${px(top + 8)}z" fill="${awning}"/><path d="M${px(x - 6)} ${px(top + 8)}H${px(x + width + 6)}" stroke="#1a1220" stroke-width="2"/>`;
    const panels = Math.max(2, Math.round(width / 16));
    const panelWidth = (width - 10) / panels;
    const curtain = Array.from({ length: panels }, (_, k) => rect(x + 5 + k * panelWidth + 1, top + 10, panelWidth - 2, Math.min(10, height * 0.3), '#f4efe4', 'opacity=".9"')).join('');
    return light + body + window + curtain + roof;
  }
  const wheels = [x + 6, x + width - 6].map((wx) => `<circle cx="${px(wx)}" cy="${STREET_Y - 4}" r="3.5" fill="#1a1220" stroke="#6a5060" stroke-width="1.5"/>`).join('');
  return light + body + window + rect(x - 3, top + 2, width + 6, 6, awning, 'rx="2"') + wheels;
}

// A crowd of small people that walk slowly in front of the stalls.
const CLOTHES = ['#d0505a', '#3f78c4', '#e0b040', '#4a9a7a', '#9a6ad0', '#e07a40', '#c8cde0', '#2f3f6a', '#b0485a'];
const SKIN = ['#f1c9a5', '#d9a77c', '#b47a52', '#8a5a3a'];

export function drawCrowd({ data, width, full }) {
  const random = seededRandom(13 + data.history.length);
  const count = full ? 30 : 17;
  const people = Array.from({ length: count }, () => {
    const back = random() < 0.45;
    const child = random() < 0.15;
    return { x: 8 + random() * (width - 16), y: back ? STREET_Y + 8 : STREET_Y + 13, scale: (back ? 1 : 1.2) * (child ? 0.68 : 0.95 + random() * 0.2), back, random: [random(), random(), random(), random(), random()] };
  });
  // The people at the back are drawn first.
  people.sort((a, b) => a.y - b.y);
  return people.map(({ x, y, scale, back, random: [r1, r2, r3, r4, r5] }) => {
    const clothes = CLOTHES[Math.floor(r1 * CLOTHES.length)];
    const skin = SKIN[Math.floor(r2 * SKIN.length)];
    const carry = r3 < 0.25 ? '<path d="M3 -10l4 -5" stroke="#3a2a2a" stroke-width="1"/><circle cx="7.5" cy="-16" r="2.4" fill="#ff9a4a"/>' : '';
    const person = '<path d="M-1.6 0v-6M1.6 0v-6" stroke="#1a1626" stroke-width="1.8" stroke-linecap="round"/>' +
      `<rect x="-3.2" y="-14" width="6.4" height="9" rx="2.4" fill="${clothes}"/><circle cy="-16.8" r="2.7" fill="${skin}"/>${carry}`;
    const shade = back ? ' opacity=".8"' : '';
    return `<g transform="translate(${px(x)} ${y}) scale(${px(scale)})"${shade}><g class="walker" style="animation-duration:${px(6 + r4 * 6)}s;animation-delay:${px(-r5 * 12)}s">${person}</g></g>`;
  }).join('');
}
