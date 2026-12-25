// The scene of each rank. A scene returns SVG for 4 layers: `back` is behind the mountain,
// `rock` is on it, `middle` is in front of it, and `front` is in front of the ridge labels.

import {
  circle as plainCircle,
  element,
  ellipse,
  group,
  path,
  type Point,
  px,
  type Random,
} from '../../shared/index.ts';
import { meteor } from '../utils/index.ts';
import type { Context } from './context.ts';
import type { Peak } from './mountain.ts';
import type { SceneName } from './ranks.ts';

interface Layers {
  readonly back: string;
  readonly rock: string;
  readonly middle: string;
  readonly front: string;
}
interface SceneContext extends Context {
  readonly peaks: readonly Peak[];
}
type Scene = (ctx: SceneContext) => Partial<Layers>;

const FIREFLY = { green: '#eaff9a', gold: '#ffe9a0' };
const CAMP = {
  ribbon: '#8d97c4',
  ground: '#1b2040',
  light: '#ff9a4a',
  tent: '#e8b45a',
  door: '#a8742e',
  wood: '#5a3a24',
  flame: '#ff9a3c',
};
const FOREST_LIGHT = '#62d06f';
const MOON = { light: '#a9c4ff', face: '#eaf1ff', crater: '#c3d3f5', snow: '#ffffff' };
const SUN = { light: '#ffd27a', face: '#ffe9ae', sunrise: '#ffb04d', haze: '#ffb45c' };
const CLOUD = { sunny: '#ffe2bd', storm: '#3a1c38', space: '#b08ac8', summit: '#ffe7b0' };
const VOLCANO = { light: '#ff5a2a', ember: '#ffb05a', lava: '#ff7a2e', hot: '#ffe08a' };
const LIGHTNING = { light: '#ffb0a0', bolt: '#fff6dc' };
const PLANET = { light: '#b8305a', face: '#c8506a', band: '#e88a92', ring: '#ffc9a8' };

// The scenes write a circle with a space before its end, also when it has no more attributes.
const circle = (x: number, y: number, r: number, fill: string, attributes = ''): string =>
  plainCircle(x, y, r, fill).replace('/>', ` ${attributes}/>`);

const glow = (x: number, y: number, rx: number, ry: number, fill: string, opacity: number) =>
  ellipse(x, y, rx, ry, fill, { opacity, filter: 'url(#blur)' });

const sun = (x: number, y: number, r: number): string =>
  glow(x, y, r * 2.6, r * 2, SUN.light, 0.5) + circle(x, y, r, SUN.face);

// A band of light that drifts in the sky.
function ribbon(width: number, fill: string, opacity: number): string {
  const top = `M-60 190Q${px(width * 0.2)} 60 ${px(width * 0.48)} 128T${width + 70} 50`;
  const bottom = `V128Q${px(width * 0.7)} 150 ${px(width * 0.5)} 190T-60 250z`;
  return group({ class: 'drift' }, path(top + bottom, { fill, opacity, filter: 'url(#blur)' }));
}

const meteors = (width: number, count: number): string =>
  Array.from({ length: count }, (_, i) =>
    meteor(width * (0.3 + i * 0.18), 14 + i * 16, px(i * 2.3 + 1)),
  ).join('');

const CLOUD_GAP = 52;

function clouds({ width, random }: Context, y: number, fill: string, opacity: number): string {
  const puffs = Array.from({ length: Math.ceil(width / CLOUD_GAP) + 2 }, (_, i) => {
    const [rx, ry] = [38 + random() * 22, 11 + random() * 8];
    return ellipse(i * CLOUD_GAP - 30, y + (i % 3) * 6, rx, ry, fill);
  });
  return group({ class: 'drift', opacity }, puffs.join(''));
}

interface SpeckLook {
  readonly count: number;
  readonly fill: string;
  readonly top: number;
  readonly height: number;
  readonly className: string;
}

// Small moving points: fireflies, snowflakes or embers.
function specks({ width, random }: Context, look: SpeckLook): string {
  const { count, fill, top, height, className } = look;
  return Array.from({ length: count }, () => {
    const attributes = `class="${className}" style="animation-delay:${px(-random() * 6)}s"`;
    const [x, y] = [random() * width, top + random() * height];
    return circle(x, y, 1 + random() * 1.5, fill, attributes);
  }).join('');
}

// The places for the moon or the planet, the best first. Each one is [share of the width, y].
const SKY_SPOTS: readonly Point[] = [
  [0.62, 62],
  [0.74, 72],
  [0.5, 58],
  [0.86, 78],
  [0.56, 120],
  [0.68, 130],
  [0.2, 188],
  [0.3, 176],
  [0.13, 174],
  [0.1, 170],
];
const DEFAULT_SPOT: Point = [0.6, 70];

function skySpot({ width, placer }: Context, radius: number): Point {
  const isFree = ([share, y]: Point) => {
    const size = { width: radius * 2, height: radius * 2 };
    const box = { x: share * width - radius, y: y - radius, ...size };
    return placer.isFree(box) && placer.isOffRidge(box);
  };
  const [share, y] = SKY_SPOTS.find(isFree) ?? DEFAULT_SPOT;
  return [share * width, y];
}

const LAVA_SHARE = 0.62;

function lava(peaks: readonly Peak[], random: Random): string {
  const round = { 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };
  const flows = peaks
    .filter(() => random() < LAVA_SHARE)
    .map((at) => {
      const bend = random() * 12;
      const top = `M${at(0, 2)}L${at(5, 26)} ${at(-3, 48 + bend)}`;
      const flow = `${top} ${at(8, 78)} ${at(1, 110 + bend * 3)}`;
      return (
        path(flow, { fill: 'none', stroke: VOLCANO.lava, 'stroke-width': 3, ...round }) +
        path(top, { fill: 'none', stroke: VOLCANO.hot, 'stroke-width': 1.4 })
      );
    });
  return group({ class: 'lava' }, flows.join(''));
}

// A tent and a fire at the foot of the mountain.
const camp: Scene = ({ width, full }) => {
  const x = width - (full ? 110 : 66);
  const flame = element('path', {
    class: 'flame',
    style: 'transform-origin:13px 363px',
    d: 'M13 344q9 11 4 19h-9q-4 -7 5 -19z',
    fill: CAMP.flame,
  });
  const middle = [
    ellipse(-8, 368, 50, 7, CAMP.ground),
    glow(0, 350, 40, 20, CAMP.light, 0.6),
    path('M-44 366l20 -28 20 28z', { fill: CAMP.tent }),
    path('M-24 338l20 28h-14z', { fill: CAMP.door }),
    path('M6 366l14 -3M6 363l14 3', { stroke: CAMP.wood, 'stroke-width': 3 }),
    flame,
  ].join('');
  return {
    back: ribbon(width, CAMP.ribbon, 0.16),
    middle: group({ transform: `translate(${x} -62)` }, middle),
  };
};

const fireflies: Scene = (ctx) => ({
  back: glow(ctx.width * 0.6, 210, ctx.width * 0.4, 46, FOREST_LIGHT, 0.3),
  middle: specks(ctx, {
    count: ctx.full ? 34 : 20,
    fill: FIREFLY.green,
    top: 190,
    height: 170,
    className: 'firefly',
  }),
});

const moon: Scene = (ctx) => {
  const [x, y] = skySpot(ctx, 30);
  const craters = circle(x - 9, y - 7, 5, MOON.crater) + circle(x + 8, y + 9, 6, MOON.crater);
  return {
    back: glow(x, y, 66, 60, MOON.light, 0.5) + circle(x, y, 27, MOON.face) + craters,
    front: specks(ctx, {
      count: ctx.full ? 44 : 24,
      fill: MOON.snow,
      top: 20,
      height: 300,
      className: 'snowflake',
    }),
  };
};

const sunrise: Scene = ({ width }) => ({
  back: sun(width * 0.6, 196, 40) + glow(width * 0.6, 220, width * 0.5, 50, SUN.sunrise, 0.55),
});

const seaOfClouds: Scene = (ctx) => ({
  back:
    sun(ctx.width * 0.56, 176, 50) +
    glow(ctx.width * 0.5, 210, ctx.width * 0.55, 56, SUN.haze, 0.6),
  middle: clouds(ctx, 292, CLOUD.sunny, 0.3),
});

const volcano = (ctx: SceneContext) => ({
  back: glow(ctx.width * 0.55, 200, ctx.width * 0.5, 60, VOLCANO.light, 0.55),
  rock: lava(ctx.peaks, ctx.random),
  front: specks(ctx, {
    count: ctx.full ? 40 : 24,
    fill: VOLCANO.ember,
    top: 60,
    height: 260,
    className: 'ember',
  }),
});

const storm: Scene = (ctx) => {
  const layers = volcano(ctx);
  const x = ctx.width * 0.6;
  const branch = `M${px(x - 8)} 91l14 12 -3 14`;
  const bolt = `M${px(x)} 34l-9 24 9 7 -17 26 10 6 -15 36${branch}`;
  const lightning = group(
    {
      class: 'lightning',
      fill: 'none',
      'stroke-linejoin': 'round',
      'stroke-linecap': 'round',
    },
    path(bolt, { stroke: LIGHTNING.light, 'stroke-width': 9, opacity: '.3' }) +
      path(bolt, { stroke: LIGHTNING.bolt, 'stroke-width': 2.6 }),
  );
  return { ...layers, back: layers.back + clouds(ctx, 26, CLOUD.storm, 0.9) + lightning };
};

// A planet with a ring.
const space: Scene = (ctx) => {
  const [x, y] = skySpot(ctx, 31);
  const planet = [
    circle(0, 0, 28, PLANET.face),
    path('M-27 7q27 12 54 -2M-26 -9q26 10 52 0', {
      stroke: PLANET.band,
      'stroke-width': 4,
      fill: 'none',
      opacity: '.6',
    }),
    element('ellipse', {
      rx: 48,
      ry: 10,
      fill: 'none',
      stroke: PLANET.ring,
      'stroke-width': 3.5,
      transform: 'rotate(-16)',
      'stroke-dasharray': '118 70',
      'stroke-dashoffset': -2,
    }),
  ].join('');
  return {
    back:
      glow(ctx.width * 0.3, 190, ctx.width * 0.5, 60, PLANET.light, 0.4) +
      group({ transform: `translate(${px(x)} ${px(y)})` }, planet),
    middle: clouds(ctx, 300, CLOUD.space, 0.22),
  };
};

const RAYS = 18;

const summit: Scene = (ctx) => {
  const [x, y] = ctx.now;
  const rays = Array.from({ length: RAYS }, (_, i) => {
    const transform = `rotate(${(i * 360) / RAYS})`;
    return path('M0 0L-13 -460H13z', { transform, fill: 'url(#ray)' });
  }).join('');
  return {
    back:
      circle(x, y, ctx.width * 0.62, 'url(#halo)') +
      group({ transform: `translate(${px(x)} ${px(y)})` }, group({ class: 'rays' }, rays)) +
      meteors(ctx.width, 3),
    middle: clouds(ctx, 296, CLOUD.summit, 0.26),
    front: specks(ctx, {
      count: ctx.full ? 60 : 34,
      fill: FIREFLY.gold,
      top: 60,
      height: 260,
      className: 'firefly',
    }),
  };
};

const SCENES: Readonly<Record<SceneName, Scene>> = {
  camp,
  fireflies,
  aurora: ({ width, rank }) => ({ back: ribbon(width, rank.color, 0.42) + meteors(width, 1) }),
  moon,
  meteors: ({ width, rank }) => ({ back: ribbon(width, rank.color, 0.5) + meteors(width, 4) }),
  sunrise,
  clouds: seaOfClouds,
  volcano,
  storm,
  space,
  summit,
};

export function drawScene(ctx: SceneContext): Layers {
  return { back: '', rock: '', middle: '', front: '', ...SCENES[ctx.rank.scene](ctx) };
}
