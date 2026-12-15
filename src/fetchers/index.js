import { fetchCodechef } from './codechef.js';
import { fetchCodeforces } from './codeforces.js';
import { fetchGithub } from './github.js';
import { fetchLeetcode } from './leetcode.js';

// One fetcher for each platform: async (username, { fetch }) => data.
// The data must agree with the platform's `data` in src/schema.js.
export const FETCHERS = {
  leetcode: fetchLeetcode,
  codeforces: fetchCodeforces,
  codechef: fetchCodechef,
  github: fetchGithub,
};
