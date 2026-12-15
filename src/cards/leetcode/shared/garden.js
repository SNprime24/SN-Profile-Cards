// The parts that both LeetCode cards share: a garden at night with the moon, far hills and fireflies.
// The problems card is in ../Problems/, and the contest card is in ../Contest/.

import { formatNumber, halo, px, rect, seededRandom, text } from '../../../svg.js';
import { verticalGradient } from '../../utils/card.js';
import { cardHeight, isFullWidth } from '../../utils/layout.js';
import { createPlacer } from '../../utils/placer.js';

// The LeetCode colours of the difficulties.
export const DIFFICULTY_COLORS = { Easy: '#00b8a3', Medium: '#ffc01e', Hard: '#ef4743' };
export const SKY = ['#070a1c', '#18204a', '#2a2a60'];
export const SKY_STOPS = [0, 0.45, 0.8];
// The plants stand on this line.
export const GROUND = 398;
// The dark outline behind a text over the sky, and over the hills.
export const SKY_HALO = '#0a0e24';
export const HILL_HALO = '#131840';
// The value of a fact that has no data yet.
export const NONE = '–';

// The values that each drawing step of a card uses. The header takes its place first.
export function createContext(width, theme, seed) {
  const full = isFullWidth(width);
  const placer = createPlacer(width);
  placer.reserve({ x: 14, y: 10, width: 150, height: 120 });
  return { width, full, height: cardHeight(full), theme, random: seededRandom(seed), placer };
}

export const drawSky = ({ width, height }) => rect(0, 0, width, height, 'url(#sky)');
export const skyDefs = () => verticalGradient('sky', SKY, SKY_STOPS);

export const ANIMATIONS = {
  fly: '@keyframes fly{0%,100%{opacity:.2;transform:translate(0,0)}50%{opacity:1;transform:translate(7px,-9px)}}.fly{animation:fly 5s ease-in-out infinite}',
  fall: '@keyframes fall{0%{opacity:0;transform:translate(0,0) rotate(0)}10%{opacity:1}100%{opacity:0;transform:translate(-50px,130px) rotate(320deg)}}.fall{animation:fall 8s linear infinite;transform-box:fill-box;transform-origin:center}',
  glow: '@keyframes glow{50%{opacity:.25}}.glow{animation:glow 3s ease-in-out infinite}',
  sway: '@keyframes sway{from{transform:rotate(-6deg)}to{transform:rotate(6deg)}}.sway{animation:sway 3s ease-in-out infinite alternate}',
  shake: '@keyframes shake{from{transform:rotate(-1.1deg)}to{transform:rotate(1.1deg)}}.shake{animation:shake 3s ease-in-out infinite alternate}',
  drop: '@keyframes drop{0%{opacity:0;transform:translate(0,0) rotate(0)}8%{opacity:1}50%{transform:translate(-24px,80px) rotate(200deg)}90%{opacity:1}100%{opacity:0;transform:translate(-6px,170px) rotate(400deg)}}.drop{animation:drop 8s linear infinite;transform-box:fill-box;transform-origin:center}',
  drop2: '@keyframes drop2{0%{opacity:0;transform:translate(0,0) rotate(0)}8%{opacity:1}50%{transform:translate(22px,85px) rotate(-180deg)}90%{opacity:1}100%{opacity:0;transform:translate(4px,170px) rotate(-380deg)}}.drop2{animation:drop2 8s linear infinite;transform-box:fill-box;transform-origin:center}',
};

export function drawMoon({ width, full }) {
  const [x, y] = full ? [width * 0.9, 96] : [width - 62, 96];
  return `<circle cx="${px(x)}" cy="${y}" r="46" fill="#fff3c4" opacity=".03"/><circle cx="${px(x)}" cy="${y}" r="32" fill="#fff3c4" opacity=".05"/>` +
    `<circle cx="${px(x)}" cy="${y}" r="22" fill="#fff3c4"/><circle cx="${px(x + 7)}" cy="${y - 5}" r="5" fill="#e9dca8"/><circle cx="${px(x - 8)}" cy="${y + 7}" r="3" fill="#e9dca8"/>`;
}

// 2 rows of low hills behind the garden.
export function drawHills({ width }) {
  const hill = (y, amp, fill) => `<path d="M0 ${y}Q${px(width * 0.2)} ${y - amp} ${px(width * 0.42)} ${px(y - amp * 0.4)}T${px(width * 0.8)} ${px(y - amp * 0.7)}T${width} ${px(y - amp * 0.2)}V${GROUND}H0Z" fill="${fill}"/>`;
  return hill(GROUND - 46, 40, '#1a2050') + hill(GROUND - 16, 30, '#131840');
}

// One firefly for each contest, up to 40. They stay out of the header.
export function drawFireflies({ width, full, random }, count) {
  const top = full ? 60 : 150;
  let flies = '';
  for (let i = 0; i < Math.min(count, 40); i++) {
    let x, y;
    do {
      x = 16 + random() * (width - 32);
      y = top + random() * (GROUND - 20 - top);
    } while (x < 250 && y < 140);
    flies += `<g transform="translate(${px(x)} ${px(y)})"><g class="fly" style="animation-delay:${px(random() * 5)}s"><circle r="6" fill="#e8ff8a" opacity=".22"/><circle r="1.8" fill="#f6ffc4"/></g></g>`;
  }
  return flies;
}

// The big number with its unit after it, for example "600 solved".
export function drawUnit(theme, value, unit) {
  const big = formatNumber(value);
  const digits = big.replace(/\D/g, '').length;
  return text(32 + digits * 31 + (big.length - digits) * 13, 85, 16, theme.soft, unit, halo(SKY_HALO));
}

// A small label at the foot of the scene, above the facts panel.
export const footLabel = (theme, content) => text(24, GROUND - 8, 13, theme.soft, content, halo(HILL_HALO));
