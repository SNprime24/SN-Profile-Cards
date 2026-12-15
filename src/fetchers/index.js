import { fetchCodeforces } from './codeforces.js';

// One fetcher for each platform: async (username, { fetch }) => data.
// The data must agree with the platform's `data` in src/schema.js.
// Issues #5 to #7 add the other fetchers.
export const FETCHERS = {
  codeforces: fetchCodeforces,
};
