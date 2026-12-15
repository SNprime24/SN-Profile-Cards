// The night sky: stars, shooting stars and fireworks. One star in 3 twinkles.

import { px } from '../../svg.js';

// `spacing` is the width for each star: a smaller value gives more stars.
export function drawStars({ width, random }, { spacing = 9, height = 190 } = {}) {
  let stars = '';
  for (let i = 0; i < width / spacing; i++) {
    const [x, y, r] = [random() * width, random() * height, 0.5 + random()];
    const look = i % 3 === 0
      ? `style="animation:twinkle ${px(2 + random() * 4)}s ${px(random() * 4)}s infinite"`
      : `opacity="${px(0.3 + random() * 0.7)}"`;
    stars += `<circle cx="${px(x)}" cy="${px(y)}" r="${px(r)}" fill="#eef1ff" ${look}/>`;
  }
  return stars;
}

// The CSS animations of the shooting stars and the fireworks, by class name.
export const SKY_ANIMATIONS = {
  meteor: '@keyframes meteor{0%{transform:none;opacity:0}1%{opacity:1}7%,100%{transform:translate(120px,40px);opacity:0}}.meteor{opacity:0;animation:meteor 9s linear infinite}',
  firework: '@keyframes burst{0%{transform:scale(.2);opacity:0}15%{opacity:1}60%,100%{transform:scale(1);opacity:0}}.firework{animation:burst 4.2s ease-out infinite}',
};

// A shooting star starts at (x, y) and moves 120 to the right and 40 down.
// `angle` turns it clockwise in degrees, and `flip` makes it move to the left.
export function meteor(x, y, delay, { angle = 0, flip = false } = {}) {
  const streak = (startX, startY) => `<path class="meteor" style="animation-delay:${delay}s" d="M${px(startX)} ${px(startY)}l46 15" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>`;
  if (!angle && !flip) return streak(x, y);
  return `<g transform="translate(${px(x)} ${px(y)})${flip ? ' scale(-1 1)' : ''}${angle ? ` rotate(${angle})` : ''}">${streak(0, 0)}</g>`;
}

// The far end of the path of a shooting star, from its start.
export function meteorEnd({ angle = 0, flip = false } = {}) {
  const [length, drop, turn] = [166, 55, (angle * Math.PI) / 180];
  const x = length * Math.cos(turn) - drop * Math.sin(turn);
  return [flip ? -x : x, length * Math.sin(turn) + drop * Math.cos(turn)];
}

// Fireworks in mixed colours.
export const FIREWORK_COLORS = ['#ff5c72', '#ffc531', '#4cc26a', '#5fb8ff', '#c58bff', '#ff8f2e', '#7cf2d0', '#ff7ad9', '#fff3c4'];

// 3 shapes: rays, rings of sparks, and rays with a spark at each end.
export function firework(x, y, size, [main, second], shape, delay) {
  const at = (count, radius) => Array.from({ length: count }, (_, k) => {
    const angle = (k / count) * Math.PI * 2;
    return [Math.cos(angle) * radius, Math.sin(angle) * radius];
  });
  const sparks = (count, radius, r, fill) => at(count, radius).map(([dx, dy]) => `<circle cx="${px(dx)}" cy="${px(dy)}" r="${r}" fill="${fill}"/>`).join('');
  const rays = (count, length) => `<path d="${at(count, length).map(([dx, dy]) => `M${px(dx * 0.32)} ${px(dy * 0.32)}L${px(dx)} ${px(dy)}`).join('')}" stroke="${main}" stroke-width="2" stroke-linecap="round"/>`;
  const shapes = [
    () => rays(12, size),
    () => sparks(14, size, 1.9, main) + sparks(8, size * 0.55, 1.6, second),
    () => rays(10, size * 0.8) + sparks(10, size, 2.1, second),
  ];
  return `<g transform="translate(${px(x)} ${px(y)})"><g class="firework" style="animation-delay:${delay}s" opacity=".9">${shapes[shape]()}<circle r="2.4" fill="#fff6d8"/></g></g>`;
}
