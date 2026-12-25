// The pot of the bonsai on a low wooden stand, and the raked gravel in front of it.

import { ellipse, path, px, rect } from '../../../shared/index.ts';
import { GROUND } from '../shared/index.ts';
import { BASE } from './layout.ts';

const STAND = { top: '#4a2f2a', foot: '#3a2420' };
const POT = { body: '#3b2f66', light: '#54469a', soil: '#2f6b4f' };
const GRAVEL = { ground: '#0e1230', line: '#232a5a', ring: '#2a3266' };
const ROCK = { side: '#2b3160', top: '#3e4682' };
const GRAVEL_HEIGHT = 34;
const GRAVEL_LINES = 4;

// A later stage has a wider pot.
export function drawPot(x: number, stage: number): string {
  const half = 16 + stage * 7;
  const [left, right] = [x - half, x + half];
  const pot = [
    `M${px(left)} ${BASE + 4}H${px(right)}`,
    `L${px(right - 5)} ${GROUND - 12}H${px(left + 5)}Z`,
  ].join('');
  return [
    rect(left - 14, GROUND - 12, (half + 14) * 2, 6, STAND.top, 'rx="2"'),
    rect(left - 8, GROUND - 6, 6, 6, STAND.foot),
    rect(right + 2, GROUND - 6, 6, 6, STAND.foot),
    path(pot, { fill: POT.body }),
    rect(left, BASE + 4, half * 0.5, GROUND - 16 - BASE, POT.light, 'opacity=".6"'),
    rect(left - 4, BASE, half * 2 + 8, 6, POT.light, 'rx="2"'),
    ellipse(x, BASE, half - 2, 4, POT.soil),
  ].join('');
}

// Raked gravel in front of the pot, with one rock.
export function drawGravel(width: number, rockX: number): string {
  const lines = Array.from({ length: GRAVEL_LINES }, (_, k) => {
    const y = GROUND + 7 + k * 8;
    const wave = `M0 ${y}Q${px(width / 4)} ${y - 3} ${px(width / 2)} ${y}T${width} ${y}`;
    return path(wave, { stroke: GRAVEL.line, 'stroke-width': 1.3, fill: 'none' });
  });
  const ring = { stroke: GRAVEL.ring, 'stroke-width': 1.3 };
  return [
    rect(0, GROUND, width, GRAVEL_HEIGHT, GRAVEL.ground),
    ...lines,
    ellipse(rockX, GROUND + 16, 40, 13, GRAVEL.ground, ring),
    ellipse(rockX, GROUND + 15, 24, 8, ROCK.side),
    ellipse(rockX - 4, GROUND + 12, 14, 4, ROCK.top),
  ].join('');
}
