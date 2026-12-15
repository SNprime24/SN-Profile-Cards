// The sizes that all cards share.

export const HALF_WIDTH = 414;
export const FULL_WIDTH = 840;
// The facts panel starts here, on both sizes.
export const PANEL_Y = 432;

export const isFullWidth = (width) => width > 600;
export const cardHeight = (full) => (full ? 520 : 596);
