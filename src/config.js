// Reads the usernames and the card settings from the profile-config.json of the profile repo.

import { VIEWS } from './cards/github/Overall/index.js';

export function usernames(config) {
  return {
    github: config.github?.username,
    leetcode: config.platforms?.leetcode?.username,
    codeforces: config.platforms?.codeforces?.username,
    codechef: config.platforms?.codechef?.username,
  };
}

// The settings of the cards. With no config, the city card shows the weeks.
// github.city.views: the views to make, in order. github.city.autoSwitch: the main city card shows all of them in turn.
export function cardSettings(config = {}) {
  const city = config.github?.city ?? {};
  const views = city.views ?? ['weeks'];
  const wrong = Array.isArray(views) ? views.filter((view) => !VIEWS.includes(view)) : [views];
  if (!Array.isArray(views) || views.length === 0 || wrong.length > 0) {
    throw new Error(`profile-config.json: github.city.views must be a list with some of ${VIEWS.join(', ')}`);
  }
  if (city.autoSwitch !== undefined && typeof city.autoSwitch !== 'boolean') throw new Error('profile-config.json: github.city.autoSwitch must be true or false');
  return { github: { cityViews: views, autoSwitch: city.autoSwitch ?? false } };
}
