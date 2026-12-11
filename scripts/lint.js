// Checks the syntax of each .js file, and the format of each text file.
// It needs no packages. Run: npm run lint

import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const TEXT = /\.(js|json|md|yml|yaml|svg)$|^\.git(attributes|ignore)$/;

function trackedFiles() {
  const git = spawnSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' });
  if (git.status !== 0) throw new Error(`git ls-files failed: ${git.stderr}`);
  return git.stdout.split('\n').filter(Boolean);
}

export function formatProblems(name, text) {
  const problems = [];
  if (text.includes('\r')) problems.push(`${name}: uses CRLF line ends, use LF`);
  if (text.length > 0 && !text.endsWith('\n')) problems.push(`${name}: no newline at the end`);
  text.split(/\r?\n/).forEach((line, i) => {
    if (/[ \t]+$/.test(line)) problems.push(`${name}:${i + 1}: space at the end of the line`);
    if (/^\t/.test(line) && !name.endsWith('.md')) problems.push(`${name}:${i + 1}: tab indent, use spaces`);
  });
  return problems;
}

function main() {
  const problems = [];
  for (const name of trackedFiles()) {
    const base = name.split('/').pop();
    if (!TEXT.test(base)) continue;
    problems.push(...formatProblems(name, readFileSync(name, 'utf8')));
    if (name.endsWith('.js')) {
      const check = spawnSync(process.execPath, ['--check', name], { encoding: 'utf8' });
      if (check.status !== 0) problems.push(`${name}: syntax error\n${check.stderr.trim()}`);
    }
  }
  problems.forEach((p) => console.error(p));
  if (problems.length > 0) process.exit(1);
  console.log('Lint passed.');
}

if (import.meta.main) main();
