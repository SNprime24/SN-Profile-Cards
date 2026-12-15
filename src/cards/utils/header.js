// The top of a card: the platform name, the username, and the rating or "Unrated".

import { BOLD, END, formatNumber, text } from '../../svg.js';

// The platform name on the left and the username on the right. The username keeps its place.
export function drawTitle({ theme, width, placer }, title, username) {
  const userWidth = username.length * 8 + 14;
  placer.reserve({ x: width - userWidth, y: 14, width: userWidth, height: 24 });
  return text(24, 34, 18, theme.text, title, BOLD) + text(width - 14, 32, 14, theme.soft, username, END);
}

export const drawRating = (theme, rating) => text(24, 85, 54, theme.text, formatNumber(rating), `${BOLD} letter-spacing="-1.5"`);

export const drawUnrated = (theme) => text(24, 80, 42, theme.text, 'Unrated', `${BOLD} letter-spacing="-1"`) + text(24, 108, 15, theme.soft, 'No rated contests yet');
