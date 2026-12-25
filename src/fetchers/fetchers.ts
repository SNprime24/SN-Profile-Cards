// The list of the fetchers, one for each platform.

import type { Platform } from '../shared/index.ts';
import { fetchCodechef } from './codechef.ts';
import { fetchCodeforces } from './codeforces.ts';
import { fetchGithub } from './github.ts';
import type { Fetcher } from './http.ts';
import { fetchLeetcode } from './leetcode.ts';

// The data must agree with the `data` of the platform in src/shared/schema.ts.
export const FETCHERS: Readonly<Record<Platform, Fetcher>> = {
  leetcode: fetchLeetcode,
  codeforces: fetchCodeforces,
  codechef: fetchCodechef,
  github: fetchGithub,
};
