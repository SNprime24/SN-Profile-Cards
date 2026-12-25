// The sizes that all cards share.

export const HALF_WIDTH = 414;
export const FULL_WIDTH = 840;
// The facts panel starts here, on both sizes.
export const PANEL_Y = 432;
// The space between the left edge and the texts.
export const LEFT = 24;

const HALF_HEIGHT = 596;
const FULL_HEIGHT = 520;
const FULL_WIDTH_FROM = 600;

export const isFullWidth = (width: number): boolean => width > FULL_WIDTH_FROM;
export const cardHeight = (full: boolean): number => (full ? FULL_HEIGHT : HALF_HEIGHT);
