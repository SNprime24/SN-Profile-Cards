// Shared helpers to write SVG. The output is the same on all systems, so tests can compare it.

const MONTHS = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const ENTITIES: ReadonlyMap<string, string> = new Map([
  ['&', '&amp;'],
  ['<', '&lt;'],
  ['>', '&gt;'],
  ['"', '&quot;'],
  ["'", '&#39;'],
]);

export const FONT = "'Segoe UI',Ubuntu,'Helvetica Neue',Arial,sans-serif";
export const BOLD = 'font-weight="800"';
export const SEMIBOLD = 'font-weight="600"';
export const MIDDLE = 'text-anchor="middle"';
export const END = 'text-anchor="end"';

export type Point = readonly [x: number, y: number];
// The attributes of an element, in order. An undefined value gives no attribute.
export type Attributes = Readonly<Record<string, string | number | undefined>>;

export const escapeXml = (value: string): string =>
  value.replace(/[&<>"']/g, (character) => ENTITIES.get(character) ?? character);

// A coordinate with a maximum of 1 decimal.
export const px = (value: number): string => String(Math.round(value * 10) / 10);

export function formatNumber(value: number): string {
  const digits = String(Math.abs(Math.round(value))).replace(/\B(?=(\d{3})+$)/g, ',');
  return value < 0 ? `−${digits}` : digits;
}

// The short name of the month of a date: 2026-02-27 becomes "Feb".
export const monthName = (isoDate: string): string => MONTHS[Number(isoDate.slice(5, 7)) - 1] ?? '';

// 2026-02-27 becomes "Feb 2026", or "27 Feb 2026" with `withDay`.
export function formatDate(isoDate: string, { withDay = false } = {}): string {
  const day = withDay ? `${Number(isoDate.slice(8, 10))} ` : '';
  return `${day}${monthName(isoDate)} ${Number(isoDate.slice(0, 4))}`;
}

// One SVG element. With no content, the element closes itself.
export function element(name: string, attributes: Attributes, content?: string): string {
  const list = Object.entries(attributes)
    .filter(([, value]) => value !== undefined)
    .map(([key, value]) => ` ${key}="${value ?? ''}"`)
    .join('');
  return content === undefined ? `<${name}${list}/>` : `<${name}${list}>${content}</${name}>`;
}

export const group = (attributes: Attributes, content: string): string =>
  element('g', attributes, content);

export const path = (d: string, attributes: Attributes): string =>
  element('path', { d, ...attributes });

export function circle(x: number, y: number, r: number, fill: string, more: Attributes = {}) {
  return element('circle', { cx: px(x), cy: px(y), r: px(r), fill, ...more });
}

export function ellipse(
  x: number,
  y: number,
  rx: number,
  ry: number,
  fill: string,
  more: Attributes = {},
): string {
  return element('ellipse', { cx: px(x), cy: px(y), rx: px(rx), ry: px(ry), fill, ...more });
}

export function text(
  x: number,
  y: number,
  size: number,
  fill: string,
  content: string,
  attributes = '',
): string {
  const place = `x="${px(x)}" y="${px(y)}" font-size="${size}" fill="${fill}"`;
  return `<text ${place} ${attributes}>${escapeXml(content)}</text>`;
}

export function rect(
  x: number,
  y: number,
  width: number,
  height: number,
  fill: string,
  attributes = '',
): string {
  const place = `x="${px(x)}" y="${px(y)}" width="${px(width)}" height="${px(height)}"`;
  return `<rect ${place} fill="${fill}" ${attributes}/>`;
}

// An outline behind a text, so that it is clear on any background.
export const halo = (color: string, width = 4): string =>
  `paint-order="stroke" stroke="${color}" stroke-width="${width}" stroke-linejoin="round"`;
