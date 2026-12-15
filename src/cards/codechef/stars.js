// The CodeChef stars. `color` follows the CodeChef colour, made lighter for a dark card.
export const STARS = [
  { stars: 1, from: -Infinity, color: '#a3a9c0' },
  { stars: 2, from: 1400, color: '#4cc26a' },
  { stars: 3, from: 1600, color: '#5f8ff0' },
  { stars: 4, from: 1800, color: '#b07ee0' },
  { stars: 5, from: 2000, color: '#ffc531' },
  { stars: 6, from: 2200, color: '#ff8f2e' },
  { stars: 7, from: 2500, color: '#ff4f60' },
];

export const starsOf = (rating) => STARS.findLast((s) => rating >= s.from);
