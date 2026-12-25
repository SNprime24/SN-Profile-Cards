// The street at the foot of the card: food stalls of different sizes and a walking crowd.

import {
  circle,
  element,
  ellipse,
  group,
  path,
  pick,
  px,
  type Random,
  rect,
  seededRandom,
} from '../../shared/index.ts';
import { PANEL_Y } from '../utils/index.ts';
import { stringBottom } from './chart.ts';
import type { Context } from './context.ts';
import { POLE_INSET, STREET_Y } from './layout.ts';

const AWNINGS = ['#d0505a', '#3f78c4', '#d0962f', '#3a9a6a', '#9a5ac4'];
const STALL = {
  light: '#ffb45c',
  body: '#2a1c2e',
  window: '#f5b45a',
  cloth: '#f4efe4',
  dark: '#1a1220',
  wheel: '#6a5060',
};
const MIN_STALL_HEIGHT = 14;
const TALL_STALL_HEIGHT = 30;
const STALL_KINDS = 3;

interface Stall {
  readonly x: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly awning: string;
}

// A stall is always lower than the bulb string above it, and it keeps clear of the labels.
export function drawStalls(ctx: Context): string {
  const { width, theme, data } = ctx;
  // Each user gets their own street.
  const random = seededRandom(5 + data.history.length * 3 + data.stars);
  const ground = `M0 ${PANEL_Y}V${STREET_Y - 4}H${width}V${PANEL_Y}z`;
  let scene = path(ground, { fill: theme.ground });
  let x = POLE_INSET + 8;
  while (x < width - POLE_INSET - 30) {
    const stallWidth = Math.min(30 + random() * 36, width - POLE_INSET - 8 - x);
    const wanted = 18 + random() * 38;
    const kind = Math.floor(random() * STALL_KINDS);
    const awning = pick(random, AWNINGS);
    const top = freeTop(ctx, x, stallWidth, wanted);
    const height = STREET_Y - top;
    if (height >= MIN_STALL_HEIGHT) {
      scene += drawStall({ x, top, width: stallWidth, height, awning }, kind);
    }
    x += stallWidth + 5 + random() * 12;
  }
  return scene;
}

// The top of a stall that has the wanted height, or less when there is less free space.
function freeTop(ctx: Context, x: number, stallWidth: number, wanted: number): number {
  let top = Math.max(STREET_Y - wanted, stringBottom(ctx, x - 4, x + stallWidth + 4));
  const isFree = () => {
    const size = { width: stallWidth + 8, height: STREET_Y - top + 6 };
    return ctx.placer.isFree({ x: x - 4, y: top - 6, ...size });
  };
  while (top < STREET_Y - MIN_STALL_HEIGHT && !isFree()) top += 4;
  return top;
}

// 3 kinds of stall: a striped awning, a tiled roof with a curtain, and a small cart on wheels.
function drawStall(stall: Stall, kind: number): string {
  const { x, top, width, height } = stall;
  const light = ellipse(x + width / 2, STREET_Y + 2, width * 0.62, 10, STALL.light, {
    opacity: '.26',
    filter: 'url(#blur)',
  });
  const body = rect(x, top + 6, width, height - 6, STALL.body);
  const [windowY, windowHeight] =
    height > TALL_STALL_HEIGHT ? [12, Math.max(6, height - 22)] : [9, height - 12];
  const look = 'opacity=".85"';
  const window = rect(x + 4, top + windowY, width - 8, windowHeight, STALL.window, look);
  const front = light + body + window;
  if (kind === 0) return front + stripedAwning(stall);
  if (kind === 1) return front + curtain(stall) + tiledRoof(stall);
  return front + cart(stall);
}

function stripedAwning({ x, top, width, awning }: Stall): string {
  const count = Math.max(3, Math.round(width / 11));
  const stripe = (width + 8) / count;
  return Array.from({ length: count }, (_, k) => {
    const edge = `a${px(stripe / 2)} 4 0 0 1 ${px(-stripe)} 0z`;
    const shape = `M${px(x - 4 + k * stripe)} ${px(top)}h${px(stripe)}v9${edge}`;
    return path(shape, { fill: k % 2 ? STALL.cloth : awning });
  }).join('');
}

function tiledRoof({ x, top, width, awning }: Stall): string {
  const start = `M${px(x - 6)} ${px(top + 8)}`;
  const right = px(x + width + 6);
  const tiles = `${start}L${px(x + width / 2)} ${px(top - 6)}L${right} ${px(top + 8)}z`;
  const edge = { stroke: STALL.dark, 'stroke-width': 2 };
  return path(tiles, { fill: awning }) + path(`${start}H${right}`, edge);
}

function curtain({ x, top, width, height }: Stall): string {
  const count = Math.max(2, Math.round(width / 16));
  const panel = (width - 10) / count;
  const panelHeight = Math.min(10, height * 0.3);
  const look = 'opacity=".9"';
  return Array.from({ length: count }, (_, k) =>
    rect(x + 5 + k * panel + 1, top + 10, panel - 2, panelHeight, STALL.cloth, look),
  ).join('');
}

function cart({ x, top, width, awning }: Stall): string {
  const border = { stroke: STALL.wheel, 'stroke-width': 1.5 };
  const wheels = [x + 6, x + width - 6].map((wheelX) =>
    circle(wheelX, STREET_Y - 4, 3.5, STALL.dark, border),
  );
  return rect(x - 3, top + 2, width + 6, 6, awning, 'rx="2"') + wheels.join('');
}

const CLOTHES = [
  '#d0505a',
  '#3f78c4',
  '#e0b040',
  '#4a9a7a',
  '#9a6ad0',
  '#e07a40',
  '#c8cde0',
  '#2f3f6a',
  '#b0485a',
];
const SKIN = ['#f1c9a5', '#d9a77c', '#b47a52', '#8a5a3a'];
const PERSON = { legs: '#1a1626', stick: '#3a2a2a', lantern: '#ff9a4a' };
const CROWD = { half: 17, full: 30 };
const BACK_SHARE = 0.45;
const CHILD_SHARE = 0.15;
const LANTERN_SHARE = 0.25;

// A crowd of small people that walk slowly in front of the stalls.
export function drawCrowd({ data, width, full }: Context): string {
  const random = seededRandom(13 + data.history.length);
  const people = Array.from({ length: full ? CROWD.full : CROWD.half }, () =>
    makePerson(random, width),
  );
  // The people at the back are drawn first.
  return people
    .sort((a, b) => a.y - b.y)
    .map(({ svg }) => svg)
    .join('');
}

function makePerson(random: Random, width: number): { y: number; svg: string } {
  const isBack = random() < BACK_SHARE;
  const isChild = random() < CHILD_SHARE;
  const x = 8 + random() * (width - 16);
  const y = STREET_Y + (isBack ? 8 : 13);
  const scale = (isBack ? 1 : 1.2) * (isChild ? 0.68 : 0.95 + random() * 0.2);
  const [clothes, skin] = [pick(random, CLOTHES), pick(random, SKIN)];
  const person = drawPerson(clothes, skin, random() < LANTERN_SHARE);
  const [duration, delay] = [px(6 + random() * 6), px(-random() * 12)];
  const style = `animation-duration:${duration}s;animation-delay:${delay}s`;
  const place = {
    transform: `translate(${px(x)} ${y}) scale(${px(scale)})`,
    opacity: isBack ? '.8' : undefined,
  };
  return { y, svg: group(place, group({ class: 'walker', style }, person)) };
}

// A person around (0, 0), which is the place between the feet. Some people carry a lantern.
function drawPerson(clothes: string, skin: string, hasLantern: boolean): string {
  const legs = { stroke: PERSON.legs, 'stroke-width': 1.8, 'stroke-linecap': 'round' };
  const lantern =
    path('M3 -10l4 -5', { stroke: PERSON.stick, 'stroke-width': 1 }) +
    circle(7.5, -16, 2.4, PERSON.lantern);
  return (
    path('M-1.6 0v-6M1.6 0v-6', legs) +
    element('rect', { x: -3.2, y: -14, width: 6.4, height: 9, rx: 2.4, fill: clothes }) +
    element('circle', { cy: -16.8, r: 2.7, fill: skin }) +
    (hasLantern ? lantern : '')
  );
}
