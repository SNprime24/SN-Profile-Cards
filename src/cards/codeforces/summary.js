// Calculates the facts on the card from the Codeforces data in stats.json.

import { nextRank, rankOf } from './ranks.js';

export function summarize(data) {
  const { history, solved } = data;
  const difficulties = solved.byDifficulty.map((d) => d.difficulty);
  const common = {
    history,
    solved,
    hardest: difficulties.length > 0 ? Math.max(...difficulties) : null,
  };
  if (history.length === 0) return { ...common, rated: false };

  const rating = history.at(-1).rating;
  const highest = Math.max(...history.map((c) => c.rating));
  const rank = rankOf(rating);
  return {
    ...common,
    rated: true,
    rating,
    highest,
    highestIndex: history.findIndex((c) => c.rating === highest),
    rank,
    next: nextRank(rank),
    best: history.reduce((best, c) => (c.place < best.place ? c : best)),
    wins: history.filter((c) => c.place === 1).length,
    // The first contest gives the first rating, so it has no gain.
    lastGain: history.length > 1 ? rating - history.at(-2).rating : null,
    gains: history.filter((c, i) => i > 0 && c.rating > history[i - 1].rating).length,
  };
}
