// The monuments behind the city: the Taj Mahal and India Gate.

import { px, rect } from '../../../svg.js';
import { GROUND_Y } from './layout.js';

// The Taj Mahal in the middle and India Gate on the left, lit by the moon.
export function drawLandmarks({ width, full }) {
  return indiaGate(width * (full ? 0.2 : 0.14), GROUND_Y, full ? 1.3 : 0.95) + tajMahal(width * (full ? 0.52 : 0.56), GROUND_Y, full ? 1.35 : 1.1);
}

function tajMahal(cx, base, scale) {
  const at = (dx, dy) => `${px(cx + dx * scale)} ${px(base - dy * scale)}`;
  const box = (x, y, w, h, fill) => rect(cx + x * scale, base - (y + h) * scale, w * scale, h * scale, fill);
  const dome = (x, y, w, h) => `<path d="M${at(x - w / 2, y)}C${at(x - w * 0.62, y + h * 0.55)} ${at(x - w * 0.2, y + h * 0.72)} ${at(x, y + h)}C${at(x + w * 0.2, y + h * 0.72)} ${at(x + w * 0.62, y + h * 0.55)} ${at(x + w / 2, y)}z" fill="url(#marble)"/>`;
  const arch = (x, y, w, h) => `<path d="M${at(x - w / 2, y)}V${px(base - (y + h * 0.65) * scale)}Q${at(x, y + h)} ${at(x + w / 2, y + h * 0.65)}V${px(base - y * scale)}z" fill="#3a3f72"/>`;
  const minaret = (x) => box(x - 3.5, 14, 7, 96, '#b9bde0') + [40, 70, 96].map((y) => box(x - 5, y, 10, 2.5, '#8e94c6')).join('') + dome(x, 110, 12, 10);
  return `<g opacity=".42">${minaret(-104)}${minaret(104)}${box(-114, 0, 228, 14, '#9da2cf')}${box(-62, 14, 124, 58, 'url(#marble)')}` +
    `${arch(0, 14, 30, 46)}${arch(-40, 18, 14, 22)}${arch(40, 18, 14, 22)}${arch(-40, 44, 14, 20)}${arch(40, 44, 14, 20)}` +
    `${box(-24, 72, 48, 16, '#c3c7e8')}${dome(0, 88, 62, 64)}<path d="M${at(0, 152)}V${px(base - 166 * scale)}" stroke="#e8c76a" stroke-width="${px(2 * scale)}"/>` +
    `${box(-50, 72, 12, 10, '#b9bde0')}${dome(-44, 82, 18, 14)}${box(38, 72, 12, 10, '#b9bde0')}${dome(44, 82, 18, 14)}</g>`;
}

function indiaGate(cx, base, scale) {
  const box = (x, y, w, h, fill) => rect(cx + x * scale, base - (y + h) * scale, w * scale, h * scale, fill);
  const arch = `<path d="M${px(cx - 15 * scale)} ${base}V${px(base - 56 * scale)}Q${px(cx)} ${px(base - 78 * scale)} ${px(cx + 15 * scale)} ${px(base - 56 * scale)}V${base}z" fill="#2a3265"/>`;
  const flame = `<ellipse cx="${px(cx)}" cy="${px(base - 6 * scale)}" rx="${px(4 * scale)}" ry="${px(6 * scale)}" fill="#ffb84d"/>`;
  return `<g opacity=".38">${box(-34, 0, 68, 92, '#a9aed6')}${arch}${box(-38, 92, 76, 9, '#c3c7e8')}${box(-27, 101, 54, 11, '#b2b7dc')}` +
    `${box(-18, 112, 36, 6, '#c3c7e8')}<path d="M${px(cx - 12 * scale)} ${px(base - 118 * scale)}q${px(12 * scale)} ${px(-12 * scale)} ${px(24 * scale)} 0z" fill="#b2b7dc"/>${flame}</g>`;
}
