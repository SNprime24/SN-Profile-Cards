// Reads the usernames and the card settings from the profile-config.json of the profile repo.

import type { Platform } from './schema.ts';
import { array, flag, type Infer, maybe, oneOf, openObject, parse, text } from '../spec/index.ts';

// The views of the GitHub city card. In a view, each building is one day, week, month or year.
export const VIEWS = ['days', 'weeks', 'months', 'years'] as const;
export type View = (typeof VIEWS)[number];

const account = maybe(openObject({ username: maybe(text) }));
const CONFIG = openObject({
  github: maybe(
    openObject({
      username: maybe(text),
      city: maybe(openObject({ views: maybe(array(oneOf(VIEWS))), autoSwitch: maybe(flag) })),
    }),
  ),
  platforms: maybe(openObject({ leetcode: account, codeforces: account, codechef: account })),
});

export type ProfileConfig = Infer<typeof CONFIG>;
export interface CardSettings {
  readonly github: { readonly cityViews: readonly View[]; readonly autoSwitch: boolean };
}

export const parseConfig = (value: unknown): ProfileConfig =>
  parse(value, CONFIG, 'profile-config.json is not valid');

export function usernames(config: ProfileConfig): Record<Platform, string | null | undefined> {
  return {
    github: config.github?.username,
    leetcode: config.platforms?.leetcode?.username,
    codeforces: config.platforms?.codeforces?.username,
    codechef: config.platforms?.codechef?.username,
  };
}

// The settings of the cards. With no config, the city card shows the weeks.
// github.city.views: the views to make, in order.
// github.city.autoSwitch: the main city card shows all of them in turn.
export function cardSettings(config: ProfileConfig = {}): CardSettings {
  const city = config.github?.city ?? {};
  const cityViews = city.views ?? ['weeks'];
  if (cityViews.length === 0) {
    const names = VIEWS.join(', ');
    throw new Error(`profile-config.json: github.city.views must have some of ${names}`);
  }
  return { github: { cityViews, autoSwitch: city.autoSwitch ?? false } };
}
