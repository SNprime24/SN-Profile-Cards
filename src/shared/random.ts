// Random numbers that are the same on each run, so that a card does not change with no reason.

export type Random = () => number;

// The constants of a common linear congruential generator.
const MULTIPLIER = 1103515245;
const INCREMENT = 12345;
const MODULUS = 2147483648;

// Random numbers from 0 to 1 that are the same for the same seed.
export function seededRandom(seed: number): Random {
  let state = seed;
  return () => {
    state = (state * MULTIPLIER + INCREMENT) % MODULUS;
    return state / MODULUS;
  };
}

// A random item of a list that has 1 or more items.
export function pick<T>(random: Random, list: readonly T[]): T {
  const item = list[Math.floor(random() * list.length)];
  if (item === undefined) throw new RangeError('The list is empty');
  return item;
}
