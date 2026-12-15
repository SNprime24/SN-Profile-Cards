// Finds free places for labels, so that they do not cover each other.
// A box is { x, y, width, height }.

const MARGIN = 6;

const overlap = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

export function createPlacer(cardWidth, ridge = []) {
  const taken = [];
  const line = ridgeBoxes(ridge);
  const isFree = (box) => !taken.some((other) => overlap(box, other));
  const isOffRidge = (box) => !line.some((other) => overlap(box, other));

  return {
    reserve(...boxes) {
      taken.push(...boxes);
    },
    isFree,
    isOffRidge,
    // A copy with the same boxes taken. The boxes that the copy takes later are not taken in this placer.
    fork() {
      const copy = createPlacer(cardWidth, ridge);
      copy.reserve(...taken);
      return copy;
    },
    boxes: () => [...taken],
    // Takes the first free position. A position that also keeps the ridge clear has priority.
    // Returns null when there is no free position.
    place(width, height, positions) {
      const free = positions
        .map(([x, y]) => ({ x, y, width, height }))
        .filter((box) => box.x >= MARGIN && box.x + width <= cardWidth - MARGIN && isFree(box));
      const box = free.find(isOffRidge) ?? free[0] ?? null;
      if (box) taken.push(box);
      return box;
    },
  };
}

// Small boxes along the ridge line.
function ridgeBoxes(points) {
  const boxes = [];
  for (let i = 1; i < points.length; i++) {
    const [x1, y1] = points[i - 1];
    const [x2, y2] = points[i];
    const steps = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 7));
    for (let s = 0; s <= steps; s++) {
      boxes.push({ x: x1 + ((x2 - x1) * s) / steps - 3, y: y1 + ((y2 - y1) * s) / steps - 4, width: 6, height: 8 });
    }
  }
  return boxes;
}
