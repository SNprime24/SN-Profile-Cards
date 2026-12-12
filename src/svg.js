// Shared helpers to write SVG. The output is the same on all systems, so snapshot tests can compare it.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export const FONT = "'Segoe UI',Ubuntu,'Helvetica Neue',Arial,sans-serif";
export const BOLD = 'font-weight="800"';
export const MIDDLE = 'text-anchor="middle"';
export const END = 'text-anchor="end"';

export const escapeXml = (value) => String(value).replace(/[&<>"']/g, (c) => ENTITIES[c]);

// A coordinate with a maximum of 1 decimal.
export const px = (value) => String(Math.round(value * 10) / 10);

export function formatNumber(value) {
  const digits = String(Math.abs(Math.round(value))).replace(/\B(?=(\d{3})+$)/g, ',');
  return value < 0 ? `−${digits}` : digits;
}

// 2026-02-27 becomes "Feb 2026", or "27 Feb 2026" with `withDay`.
export function formatDate(isoDate, { withDay = false } = {}) {
  const [year, month, day] = isoDate.split('-').map(Number);
  return `${withDay ? `${day} ` : ''}${MONTHS[month - 1]} ${year}`;
}

export function text(x, y, size, fill, content, attributes = '') {
  return `<text x="${px(x)}" y="${px(y)}" font-size="${size}" fill="${fill}" ${attributes}>${escapeXml(content)}</text>`;
}

export function rect(x, y, width, height, fill, attributes = '') {
  return `<rect x="${px(x)}" y="${px(y)}" width="${px(width)}" height="${px(height)}" fill="${fill}" ${attributes}/>`;
}

// An outline behind a text, so that it is clear on any background.
export const halo = (color, width = 4) => `paint-order="stroke" stroke="${color}" stroke-width="${width}" stroke-linejoin="round"`;

// Random numbers from 0 to 1 that are the same for the same seed.
export function seededRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}
