// The monuments behind the city: the Taj Mahal and India Gate.

import { ellipse, group, path, px, rect } from '../../../shared/index.ts';
import type { Context } from './context.ts';
import { GROUND_Y } from './layout.ts';

const MARBLE = 'url(#marble)';
const TAJ = {
  tower: '#b9bde0',
  balcony: '#8e94c6',
  base: '#9da2cf',
  drum: '#c3c7e8',
  arch: '#3a3f72',
  spire: '#e8c76a',
};
const GATE = {
  wall: '#a9aed6',
  arch: '#2a3265',
  ledge: '#c3c7e8',
  top: '#b2b7dc',
  flame: '#ffb84d',
};

// The Taj Mahal in the middle and India Gate on the left, lit by the moon.
export function drawLandmarks({ width, full }: Context): string {
  return full
    ? indiaGate(new Drawing(width * 0.2, 1.3)) + tajMahal(new Drawing(width * 0.52, 1.35))
    : indiaGate(new Drawing(width * 0.14, 0.95)) + tajMahal(new Drawing(width * 0.56, 1.1));
}

// Draws the parts of a monument around the middle of its foot. In a part, y goes up.
class Drawing {
  readonly center: number;
  readonly scale: number;

  constructor(center: number, scale: number) {
    this.center = center;
    this.scale = scale;
  }

  x(dx: number): string {
    return px(this.center + dx * this.scale);
  }

  y(dy: number): string {
    return px(GROUND_Y - dy * this.scale);
  }

  size(length: number): string {
    return px(length * this.scale);
  }

  at(dx: number, dy: number): string {
    return `${this.x(dx)} ${this.y(dy)}`;
  }

  // A box with its bottom left corner at (x, y).
  box(x: number, y: number, width: number, height: number, fill: string): string {
    const { center, scale } = this;
    const [left, top] = [center + x * scale, GROUND_Y - (y + height) * scale];
    return rect(left, top, width * scale, height * scale, fill);
  }

  // A dome with the middle of its foot at (x, y).
  dome(x: number, y: number, w: number, h: number): string {
    const side = (sign: number) => [
      this.at(x + sign * w * 0.62, y + h * 0.55),
      this.at(x + sign * w * 0.2, y + h * 0.72),
    ];
    const left = [...side(-1), this.at(x, y + h)].join(' ');
    const right = [...side(1).reverse(), this.at(x + w / 2, y)].join(' ');
    return path(`M${this.at(x - w / 2, y)}C${left}C${right}z`, { fill: MARBLE });
  }

  // A pointed arch with the middle of its foot at (x, y).
  arch(x: number, y: number, w: number, h: number): string {
    const shoulder = y + h * 0.65;
    const curve = `Q${this.at(x, y + h)} ${this.at(x + w / 2, shoulder)}`;
    const shape = `M${this.at(x - w / 2, y)}V${this.y(shoulder)}${curve}V${this.y(y)}z`;
    return path(shape, { fill: TAJ.arch });
  }
}

function tajMahal(draw: Drawing): string {
  const minaret = (x: number) => {
    const balconies = [40, 70, 96].map((y) => draw.box(x - 5, y, 10, 2.5, TAJ.balcony));
    return draw.box(x - 3.5, 14, 7, 96, TAJ.tower) + balconies.join('') + draw.dome(x, 110, 12, 10);
  };
  const spire = { stroke: TAJ.spire, 'stroke-width': draw.size(2) };
  const parts = [
    minaret(-104),
    minaret(104),
    draw.box(-114, 0, 228, 14, TAJ.base),
    draw.box(-62, 14, 124, 58, MARBLE),
    draw.arch(0, 14, 30, 46),
    draw.arch(-40, 18, 14, 22),
    draw.arch(40, 18, 14, 22),
    draw.arch(-40, 44, 14, 20),
    draw.arch(40, 44, 14, 20),
    draw.box(-24, 72, 48, 16, TAJ.drum),
    draw.dome(0, 88, 62, 64),
    path(`M${draw.at(0, 152)}V${draw.y(166)}`, spire),
    draw.box(-50, 72, 12, 10, TAJ.tower),
    draw.dome(-44, 82, 18, 14),
    draw.box(38, 72, 12, 10, TAJ.tower),
    draw.dome(44, 82, 18, 14),
  ];
  return group({ opacity: '.42' }, parts.join(''));
}

function indiaGate(draw: Drawing): string {
  const { center, scale } = draw;
  const curve = `Q${draw.at(0, 78)} ${draw.at(15, 56)}`;
  const arch = `M${draw.x(-15)} ${GROUND_Y}V${draw.y(56)}${curve}V${GROUND_Y}z`;
  const bowl = `q${draw.size(12)} ${draw.size(-12)} ${draw.size(24)} 0z`;
  const parts = [
    draw.box(-34, 0, 68, 92, GATE.wall),
    path(arch, { fill: GATE.arch }),
    draw.box(-38, 92, 76, 9, GATE.ledge),
    draw.box(-27, 101, 54, 11, GATE.top),
    draw.box(-18, 112, 36, 6, GATE.ledge),
    path(`M${draw.at(-12, 118)}${bowl}`, { fill: GATE.top }),
    ellipse(center, GROUND_Y - 6 * scale, 4 * scale, 6 * scale, GATE.flame),
  ];
  return group({ opacity: '.38' }, parts.join(''));
}
