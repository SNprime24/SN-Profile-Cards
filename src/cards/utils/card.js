// The SVG frame of a card: the size, the rounded corners, the label for screen readers and the animations.

import { escapeXml, FONT, formatDate, MIDDLE, rect, text } from '../../svg.js';

// `animations` maps a class name to its CSS. Only the animations that `body` uses go into the card.
export function renderCard({ width, height, label, defs, body, animations }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(label)}" font-family="${FONT}">` +
    `<defs><clipPath id="card"><rect width="${width}" height="${height}" rx="12"/></clipPath>${defs}</defs>` +
    `<style>${animationStyles(body, animations)}</style><g clip-path="url(#card)">${body}</g></svg>\n`;
}

// The drawing with no animation is also complete, so a viewer who asks for less motion loses nothing.
function animationStyles(body, animations) {
  const used = Object.entries(animations).filter(([name]) => body.includes(`class="${name}"`)).map(([, css]) => css);
  return `@keyframes twinkle{50%{opacity:.15}}${used.join('')}@media(prefers-reduced-motion:reduce){*{animation:none!important}}`;
}

const STALE_HEIGHT = 26;

// Adds a strip with "Last updated <date>" below a card with old values. The card gets taller,
// so the strip covers no part of the drawing. `svg` is the output of renderCard.
export function markStale(svg, fetchedAt, theme) {
  const [, width, height] = svg.match(/^<svg [^>]*?width="(\d+)" height="(\d+)"/).map(Number);
  const total = height + STALE_HEIGHT;
  const label = `Last updated ${formatDate(fetchedAt.slice(0, 10), { withDay: true })}`;
  const strip = `<g class="stale">${rect(0, height, width, STALE_HEIGHT, theme.panel)}${rect(0, height, width, 1, theme.divider)}` +
    `${text(width / 2, height + 17, 12, theme.soft, label, MIDDLE)}</g>`;
  return svg
    .replace(`width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"`, `width="${width}" height="${total}" viewBox="0 0 ${width} ${total}"`)
    .replace(/aria-label="([^"]*)"/, (_, value) => `aria-label="${value}. ${escapeXml(label)}"`)
    .replace(`<clipPath id="card"><rect width="${width}" height="${height}"`, `<clipPath id="card"><rect width="${width}" height="${total}"`)
    .replace(/<\/g><\/svg>\n$/, `${strip}</g></svg>\n`);
}

// A blur for glows. The area must be large enough for the blur of the largest shape.
export function blurFilter(deviation, { x, y, width, height }) {
  return `<filter id="blur" x="${x}" y="${y}" width="${width}" height="${height}"><feGaussianBlur stdDeviation="${deviation}"/></filter>`;
}

// A gradient from the top to the bottom.
export function verticalGradient(id, colors, offsets) {
  return `<linearGradient id="${id}" x2="0" y2="1">${colors.map((color, i) => `<stop offset="${offsets[i]}" stop-color="${color}"/>`).join('')}</linearGradient>`;
}
