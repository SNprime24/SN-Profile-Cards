// A label on a solid colour, for a rank or a star level.

import { BOLD, escapeXml, MIDDLE, px, rect, text } from '../../svg.js';

// An estimate of the width, from the length of the label.
export const badgeWidth = (label, size) => label.length * size * 0.53 + size * 1.2;

// `look` is { color, twoColors }. With `twoColors`, the first letter has a different colour,
// as Codeforces shows its Legendary Grandmaster rank.
export function drawBadge(x, y, size, look, label, theme) {
  const width = badgeWidth(label, size);
  const height = size * 1.6;
  const shadow = rect(x - 2, y - 2, width + 4, height + 4, '#05060f', 'rx="7" opacity=".6"');
  const [textX, textY] = [x + width / 2, y + size * 1.16];
  if (!look.twoColors) {
    return shadow + rect(x, y, width, height, look.color, 'rx="5"') + text(textX, textY, size, theme.ink, label, `${MIDDLE} ${BOLD}`);
  }
  const first = /^[A-Z]/.test(label) ? label[0] : '';
  return shadow + rect(x, y, width, height, '#0b0710', `rx="5" stroke="${look.color}" stroke-width="2"`) +
    `<text x="${px(textX)}" y="${px(textY)}" font-size="${size}" fill="#ff7a80" ${MIDDLE} ${BOLD}><tspan fill="${theme.text}">${first}</tspan>${escapeXml(label.slice(first.length))}</text>`;
}
