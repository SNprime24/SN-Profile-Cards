// The 11 Codeforces ranks, with the colours and the scene of each rank.

import { itemAt } from '../../shared/index.ts';

export type SceneName =
  | 'camp'
  | 'fireflies'
  | 'aurora'
  | 'moon'
  | 'meteors'
  | 'sunrise'
  | 'clouds'
  | 'volcano'
  | 'storm'
  | 'space'
  | 'summit';

export interface Rank {
  // The lowest rating of the rank.
  readonly from: number;
  readonly name: string;
  readonly short: string;
  readonly color: string;
  readonly scene: SceneName;
  readonly sky: readonly [top: string, middle: string, bottom: string];
  readonly rock: readonly [top: string, bottom: string];
  readonly hills: string;
  // The colour of the snow, or null when the mountain has no snow.
  readonly snow: string | null;
  readonly twoColors?: boolean;
}

// `color` follows the Codeforces colour, made lighter for a dark card.
// The other colours and the scene are our own design.
export const RANKS: readonly Rank[] = [
  {
    from: -Infinity,
    name: 'Newbie',
    short: 'Newbie',
    color: '#b4bad4',
    scene: 'camp',
    sky: ['#0d1124', '#232a4c', '#4b5178'],
    rock: ['#5d6890', '#232846'],
    hills: '#2a3054',
    snow: null,
  },
  {
    from: 1200,
    name: 'Pupil',
    short: 'Pupil',
    color: '#62d06f',
    scene: 'fireflies',
    sky: ['#081420', '#12304a', '#2f6b62'],
    rock: ['#4f9a6a', '#173a3a'],
    hills: '#1d4a50',
    snow: null,
  },
  {
    from: 1400,
    name: 'Specialist',
    short: 'Specialist',
    color: '#22d3c5',
    scene: 'aurora',
    sky: ['#0a0d20', '#1d2452', '#4a3f7d'],
    rock: ['#6a79cf', '#262d60'],
    hills: '#2a3268',
    snow: '#eef2ff',
  },
  {
    from: 1600,
    name: 'Expert',
    short: 'Expert',
    color: '#7b9bff',
    scene: 'moon',
    sky: ['#060a20', '#12246a', '#3d62c4'],
    rock: ['#5f8be8', '#1b2a6e'],
    hills: '#1f3680',
    snow: '#f2f6ff',
  },
  {
    from: 1900,
    name: 'Candidate Master',
    short: 'Cand. Master',
    color: '#d98bff',
    scene: 'meteors',
    sky: ['#100820', '#3a1a66', '#8a3fa8'],
    rock: ['#9a6ae0', '#2f1a5e'],
    hills: '#45257a',
    snow: '#f8ecff',
  },
  {
    from: 2100,
    name: 'Master',
    short: 'Master',
    color: '#ffb04d',
    scene: 'sunrise',
    sky: ['#141030', '#5a2858', '#f08a4c'],
    rock: ['#a8607a', '#3a1f48'],
    hills: '#6a3560',
    snow: '#fff0d8',
  },
  {
    from: 2300,
    name: 'International Master',
    short: 'Intl. Master',
    color: '#ff9838',
    scene: 'clouds',
    sky: ['#1a0f30', '#8a3048', '#ffb45c'],
    rock: ['#b8604e', '#43203c'],
    hills: '#7a3a50',
    snow: '#ffe9c4',
  },
  {
    from: 2400,
    name: 'Grandmaster',
    short: 'Grandmaster',
    color: '#ff6b6b',
    scene: 'volcano',
    sky: ['#12060c', '#4a0f1c', '#a8321e'],
    rock: ['#6a3038', '#220d16'],
    hills: '#3a1420',
    snow: null,
  },
  {
    from: 2600,
    name: 'International Grandmaster',
    short: 'Intl. GM',
    color: '#ff5252',
    scene: 'storm',
    sky: ['#0c0612', '#36102c', '#8a1c30'],
    rock: ['#5e2a3c', '#1c0a16'],
    hills: '#300f24',
    snow: null,
  },
  // Codeforces shows the first letter of this rank in a different colour.
  {
    from: 3000,
    name: 'Legendary Grandmaster',
    short: 'Legendary GM',
    color: '#ff4d55',
    scene: 'space',
    sky: ['#020308', '#0c0a20', '#3a1238'],
    rock: ['#6e3a5a', '#180c20'],
    hills: '#24102c',
    snow: '#ffd9dc',
    twoColors: true,
  },
  {
    from: 4000,
    name: 'tourist',
    short: 'tourist',
    color: '#ffd45e',
    scene: 'summit',
    sky: ['#020308', '#1c1230', '#8a5a1e'],
    rock: ['#e0a23c', '#4a2a14'],
    hills: '#4a3020',
    snow: '#fff6d6',
  },
];

export const rankOf = (rating: number): Rank =>
  RANKS.findLast((rank) => rating >= rank.from) ?? itemAt(RANKS, 0);
export const nextRank = (rank: Rank): Rank | null => RANKS[RANKS.indexOf(rank) + 1] ?? null;
