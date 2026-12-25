// The top of a card: the platform name, the username, and the rating or "Unrated".

import { BOLD, END, formatNumber, text, type Theme } from '../../shared/index.ts';
import type { CardContext } from './context.ts';
import { LEFT } from './layout.ts';

const TITLE_SIZE = 18;
const USERNAME_SIZE = 14;
const USERNAME_LETTER_WIDTH = 8;
const RATING_SIZE = 54;
const UNRATED_SIZE = 42;
const NOTE_SIZE = 15;
const MARGIN = 14;

// The platform name on the left and the username on the right. The username keeps its place.
export function drawTitle(
  { theme, width, placer }: Pick<CardContext, 'theme' | 'width' | 'placer'>,
  title: string,
  username: string,
): string {
  const userWidth = username.length * USERNAME_LETTER_WIDTH + MARGIN;
  placer.reserve({ x: width - userWidth, y: 14, width: userWidth, height: 24 });
  return (
    text(LEFT, 34, TITLE_SIZE, theme.text, title, BOLD) +
    text(width - MARGIN, 32, USERNAME_SIZE, theme.soft, username, END)
  );
}

export const drawRating = (theme: Theme, rating: number): string =>
  text(LEFT, 85, RATING_SIZE, theme.text, formatNumber(rating), `${BOLD} letter-spacing="-1.5"`);

export const drawUnrated = (theme: Theme): string =>
  text(LEFT, 80, UNRATED_SIZE, theme.text, 'Unrated', `${BOLD} letter-spacing="-1"`) +
  text(LEFT, 108, NOTE_SIZE, theme.soft, 'No rated contests yet');
