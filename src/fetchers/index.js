import { fetchCodechef } from './codechef.js';
import { fetchCodeforces } from './codeforces.js';

// One fetcher for each platform: async (username, { fetch }) => data.
// The data must agree with the platform's `data` in src/schema.js.
// Issues #5 and #6 add the other fetchers.
export const FETCHERS = {
  codeforces: fetchCodeforces,
  codechef: fetchCodechef,
};
