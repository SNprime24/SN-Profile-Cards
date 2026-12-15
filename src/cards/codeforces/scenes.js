// The scene of each rank. A scene returns SVG for 3 layers:
// `back` is behind the mountain, `middle` is in front of it, `front` is in front of the labels on the ridge.

import { px } from '../../svg.js';

const circle = (x, y, r, fill, attributes = '') => `<circle cx="${px(x)}" cy="${px(y)}" r="${px(r)}" fill="${fill}" ${attributes}/>`;
const glow = (x, y, rx, ry, fill, opacity) => `<ellipse cx="${px(x)}" cy="${px(y)}" rx="${px(rx)}" ry="${px(ry)}" fill="${fill}" opacity="${opacity}" filter="url(#blur)"/>`;
const sun = (x, y, r) => glow(x, y, r * 2.6, r * 2, '#ffd27a', 0.5) + circle(x, y, r, '#ffe9ae');

const ribbon = (w, color, opacity) => `<g class="drift"><path d="M-60 190Q${px(w * 0.2)} 60 ${px(w * 0.48)} 128T${w + 70} 50V128Q${px(w * 0.7)} 150 ${px(w * 0.5)} 190T-60 250z" fill="${color}" opacity="${opacity}" filter="url(#blur)"/></g>`;

const meteors = (w, count) => Array.from({ length: count }, (_, i) => `<path class="meteor" style="animation-delay:${px(i * 2.3 + 1)}s" d="M${px(w * (0.3 + i * 0.18))} ${14 + i * 16}l46 15" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>`).join('');

const clouds = ({ width, random }, y, fill, opacity) => {
  const puffs = Array.from({ length: Math.ceil(width / 52) + 2 }, (_, i) => `<ellipse cx="${i * 52 - 30}" cy="${y + (i % 3) * 6}" rx="${px(38 + random() * 22)}" ry="${px(11 + random() * 8)}" fill="${fill}"/>`);
  return `<g class="drift" opacity="${opacity}">${puffs.join('')}</g>`;
};

const specks = ({ width, random }, count, fill, top, height, className) => Array.from({ length: count }, () => {
  const delay = px(-random() * 6);
  return circle(random() * width, top + random() * height, 1 + random() * 1.5, fill, `class="${className}" style="animation-delay:${delay}s"`);
}).join('');

// A free place in the sky for the moon or the planet, as [x, y].
function skySpot({ width, placer }, radius) {
  const spots = [[0.62, 62], [0.74, 72], [0.5, 58], [0.86, 78], [0.56, 120], [0.68, 130], [0.2, 188], [0.3, 176], [0.13, 174], [0.1, 170]];
  const isFree = ([share, y]) => {
    const box = { x: share * width - radius, y: y - radius, width: radius * 2, height: radius * 2 };
    return placer.isFree(box) && placer.isOffRidge(box);
  };
  const [share, y] = spots.find(isFree) ?? [0.6, 70];
  return [share * width, y];
}

function lava(peaks, random) {
  const flows = peaks.filter(() => random() < 0.62).map((at) => {
    const bend = random() * 12;
    const top = `M${at(0, 2)}L${at(5, 26)} ${at(-3, 48 + bend)}`;
    return `<path d="${top} ${at(8, 78)} ${at(1, 110 + bend * 3)}" fill="none" stroke="#ff7a2e" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>` +
      `<path d="${top}" fill="none" stroke="#ffe08a" stroke-width="1.4"/>`;
  });
  return `<g class="lava">${flows.join('')}</g>`;
}

const volcano = (ctx) => ({
  back: glow(ctx.width * 0.55, 200, ctx.width * 0.5, 60, '#ff5a2a', 0.55),
  rock: lava(ctx.peaks, ctx.random),
  front: specks(ctx, ctx.full ? 40 : 24, '#ffb05a', 60, 260, 'ember'),
});

const SCENES = {
  camp({ width, full }) {
    const x = width - (full ? 110 : 66);
    return {
      back: ribbon(width, '#8d97c4', 0.16),
      middle: `<g transform="translate(${x} -62)"><ellipse cx="-8" cy="368" rx="50" ry="7" fill="#1b2040"/>${glow(0, 350, 40, 20, '#ff9a4a', 0.6)}` +
        '<path d="M-44 366l20 -28 20 28z" fill="#e8b45a"/><path d="M-24 338l20 28h-14z" fill="#a8742e"/><path d="M6 366l14 -3M6 363l14 3" stroke="#5a3a24" stroke-width="3"/>' +
        '<path class="flame" style="transform-origin:13px 363px" d="M13 344q9 11 4 19h-9q-4 -7 5 -19z" fill="#ff9a3c"/></g>',
    };
  },

  fireflies: (ctx) => ({
    back: glow(ctx.width * 0.6, 210, ctx.width * 0.4, 46, '#62d06f', 0.3),
    middle: specks(ctx, ctx.full ? 34 : 20, '#eaff9a', 190, 170, 'firefly'),
  }),

  aurora: ({ width, rank }) => ({ back: ribbon(width, rank.color, 0.42) + meteors(width, 1) }),

  moon(ctx) {
    const [x, y] = skySpot(ctx, 30);
    return {
      back: glow(x, y, 66, 60, '#a9c4ff', 0.5) + circle(x, y, 27, '#eaf1ff') + circle(x - 9, y - 7, 5, '#c3d3f5') + circle(x + 8, y + 9, 6, '#c3d3f5'),
      front: specks(ctx, ctx.full ? 44 : 24, '#ffffff', 20, 300, 'snowflake'),
    };
  },

  meteors: ({ width, rank }) => ({ back: ribbon(width, rank.color, 0.5) + meteors(width, 4) }),

  sunrise: ({ width }) => ({ back: sun(width * 0.6, 196, 40) + glow(width * 0.6, 220, width * 0.5, 50, '#ffb04d', 0.55) }),

  clouds: (ctx) => ({
    back: sun(ctx.width * 0.56, 176, 50) + glow(ctx.width * 0.5, 210, ctx.width * 0.55, 56, '#ffb45c', 0.6),
    middle: clouds(ctx, 292, '#ffe2bd', 0.3),
  }),

  volcano,

  storm(ctx) {
    const layers = volcano(ctx);
    const x = ctx.width * 0.6;
    const bolt = `M${px(x)} 34l-9 24 9 7 -17 26 10 6 -15 36M${px(x - 8)} 91l14 12 -3 14`;
    return {
      ...layers,
      back: `${layers.back}${clouds(ctx, 26, '#3a1c38', 0.9)}<g class="lightning" fill="none" stroke-linejoin="round" stroke-linecap="round">` +
        `<path d="${bolt}" stroke="#ffb0a0" stroke-width="9" opacity=".3"/><path d="${bolt}" stroke="#fff6dc" stroke-width="2.6"/></g>`,
    };
  },

  space(ctx) {
    const [x, y] = skySpot(ctx, 31);
    return {
      back: glow(ctx.width * 0.3, 190, ctx.width * 0.5, 60, '#b8305a', 0.4) +
        `<g transform="translate(${px(x)} ${px(y)})">${circle(0, 0, 28, '#c8506a')}<path d="M-27 7q27 12 54 -2M-26 -9q26 10 52 0" stroke="#e88a92" stroke-width="4" fill="none" opacity=".6"/>` +
        '<ellipse rx="48" ry="10" fill="none" stroke="#ffc9a8" stroke-width="3.5" transform="rotate(-16)" stroke-dasharray="118 70" stroke-dashoffset="-2"/></g>',
      middle: clouds(ctx, 300, '#b08ac8', 0.22),
    };
  },

  summit(ctx) {
    const rays = Array.from({ length: 18 }, (_, i) => `<path d="M0 0L-13 -460H13z" transform="rotate(${i * 20})" fill="url(#ray)"/>`).join('');
    return {
      back: circle(ctx.now.x, ctx.now.y, ctx.width * 0.62, 'url(#halo)') +
        `<g transform="translate(${px(ctx.now.x)} ${px(ctx.now.y)})"><g class="rays">${rays}</g></g>${meteors(ctx.width, 3)}`,
      middle: clouds(ctx, 296, '#ffe7b0', 0.26),
      front: specks(ctx, ctx.full ? 60 : 34, '#ffe9a0', 60, 260, 'firefly'),
    };
  },
};

// ctx: { width, full, random, rank, now: { x, y }, peaks, placer }
export function drawScene(name, ctx) {
  return { back: '', rock: '', middle: '', front: '', ...SCENES[name](ctx) };
}

export function drawStars({ width, random }, scene) {
  const spacing = scene === 'space' || scene === 'summit' ? 3 : 9;
  let stars = '';
  for (let i = 0; i < width / spacing; i++) {
    const [x, y, r] = [random() * width, random() * 190, 0.5 + random()];
    const look = i % 3 === 0
      ? `style="animation:twinkle ${px(2 + random() * 4)}s ${px(random() * 4)}s infinite"`
      : `opacity="${px(0.3 + random() * 0.7)}"`;
    stars += circle(x, y, r, '#eef1ff', look);
  }
  return stars;
}
