// Fails on a line that is longer than the maximum. docs/code-style.md describes the rule.

import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const MAX_LENGTH = 100;
const CHECKED = /\.(ts|mts|js|mjs|json|ya?ml)$/;
const IGNORED = new Set(['package-lock.json']);

// The files in git, and the new files that .gitignore does not exclude.
const files = execFileSync(
  'git',
  ['ls-files', '-z', '--cached', '--others', '--exclude-standard'],
  {
    encoding: 'utf8',
  },
).split('\0');

let errors = 0;
for (const file of new Set(files)) {
  if (!CHECKED.test(file) || IGNORED.has(file) || !existsSync(file)) continue;
  for (const [index, line] of readFileSync(file, 'utf8').split(/\r?\n/).entries()) {
    // Count characters, not UTF-16 units, so an emoji is not two.
    const { length } = Array.from(line);
    if (length <= MAX_LENGTH) continue;
    const place = `${file}:${index + 1}`;
    console.error(`${place} has ${length} characters. The maximum is ${MAX_LENGTH}.`);
    errors += 1;
  }
}
if (errors > 0) process.exitCode = 1;
