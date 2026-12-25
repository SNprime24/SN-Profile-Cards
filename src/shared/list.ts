// A helper to read a list with a strict type.

// Returns the item at `index`. A negative index counts from the end. No item gives an error.
export function itemAt<T>(list: readonly T[], index: number): T {
  const item = list.at(index);
  if (item === undefined) throw new RangeError(`No item ${index} in a list of ${list.length}`);
  return item;
}

export const sumOf = <T>(list: readonly T[], valueOf: (item: T) => number): number =>
  list.reduce((sum, item) => sum + valueOf(item), 0);
