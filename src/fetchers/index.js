// One fetcher for each platform: async (username, { fetch }) => data.
// The data must agree with the platform's `data` in src/schema.js.
// Issues #4 to #7 add the fetchers.
export const FETCHERS = {};
