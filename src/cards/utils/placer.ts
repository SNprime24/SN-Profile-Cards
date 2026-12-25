// Finds free places for labels, so that they do not cover each other.

import { itemAt, type Point } from '../../shared/index.ts';

export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface Placer {
  reserve(...boxes: readonly Box[]): void;
  isFree(box: Box): boolean;
  isOffRidge(box: Box): boolean;
  // A copy with the same boxes taken. The boxes that the copy takes later are not taken here.
  fork(): Placer;
  boxes(): Box[];
  // Takes the first free position. A position that also keeps the ridge clear has priority.
  // Returns null when there is no free position.
  place(width: number, height: number, positions: readonly Point[]): Box | null;
}

const MARGIN = 6;
// The distance between 2 boxes along the ridge line, and their size.
const RIDGE_STEP = 7;
const RIDGE_BOX = { width: 6, height: 8 };

const overlap = (a: Box, b: Box): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

export function createPlacer(cardWidth: number, ridge: readonly Point[] = []): Placer {
  const taken: Box[] = [];
  const line = ridgeBoxes(ridge);
  const isFree = (box: Box) => !taken.some((other) => overlap(box, other));
  const isOffRidge = (box: Box) => !line.some((other) => overlap(box, other));
  const isInCard = (box: Box) => box.x >= MARGIN && box.x + box.width <= cardWidth - MARGIN;

  return {
    reserve(...boxes) {
      taken.push(...boxes);
    },
    isFree,
    isOffRidge,
    fork() {
      const copy = createPlacer(cardWidth, ridge);
      copy.reserve(...taken);
      return copy;
    },
    boxes: () => [...taken],
    place(width, height, positions) {
      const free = positions
        .map(([x, y]) => ({ x, y, width, height }))
        .filter((box) => isInCard(box) && isFree(box));
      const box = free.find(isOffRidge) ?? free[0] ?? null;
      if (box) taken.push(box);
      return box;
    },
  };
}

// Small boxes along the ridge line.
function ridgeBoxes(points: readonly Point[]): Box[] {
  const boxes: Box[] = [];
  for (const [i, [x2, y2]] of points.entries()) {
    if (i === 0) continue;
    const [x1, y1] = itemAt(points, i - 1);
    const steps = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / RIDGE_STEP));
    for (let step = 0; step <= steps; step++) {
      const [x, y] = [x1 + ((x2 - x1) * step) / steps, y1 + ((y2 - y1) * step) / steps];
      boxes.push({ x: x - RIDGE_BOX.width / 2, y: y - RIDGE_BOX.height / 2, ...RIDGE_BOX });
    }
  }
  return boxes;
}
