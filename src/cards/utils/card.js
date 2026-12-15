// The SVG frame of a card: the size, the rounded corners, the label for screen readers and the animations.

import { escapeXml, FONT } from '../../svg.js';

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

// A blur for glows. The area must be large enough for the blur of the largest shape.
export function blurFilter(deviation, { x, y, width, height }) {
  return `<filter id="blur" x="${x}" y="${y}" width="${width}" height="${height}"><feGaussianBlur stdDeviation="${deviation}"/></filter>`;
}

// A gradient from the top to the bottom.
export function verticalGradient(id, colors, offsets) {
  return `<linearGradient id="${id}" x2="0" y2="1">${colors.map((color, i) => `<stop offset="${offsets[i]}" stop-color="${color}"/>`).join('')}</linearGradient>`;
}
