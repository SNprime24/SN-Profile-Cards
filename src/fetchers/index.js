import { fetchCodechef } from './codechef.js';
import { fetchCodeforces } from './codeforces.js';
import { fetchGithub } from './github.js';

// One fetcher for each platform: async (username, { fetch }) => data.
// The data must agree with the platform's `data` in src/schema.js.
// Issue #5 adds the LeetCode fetcher.
export const FETCHERS = {
  codeforces: fetchCodeforces,
  codechef: fetchCodechef,
  github: fetchGithub,
};
