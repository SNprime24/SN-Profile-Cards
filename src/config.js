// Reads the usernames from the profile-config.json of the profile repo.

export function usernames(config) {
  return {
    github: config.github?.username,
    leetcode: config.platforms?.leetcode?.username,
    codeforces: config.platforms?.codeforces?.username,
    codechef: config.platforms?.codechef?.username,
  };
}
