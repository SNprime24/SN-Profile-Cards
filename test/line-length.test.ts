// Tests the line length check.

import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import path from 'node:path';
import { test } from 'node:test';
import { makeProject } from './helpers/project.ts';

const SCRIPT = path.resolve(import.meta.dirname, '../tools/check-line-length.ts');

// Runs the check in a new git repo that has one file.
function check(name: string, text: string): { status: number | null; stderr: string } {
  const project = makeProject({ [name]: text });
  try {
    execFileSync('git', ['init', '--quiet'], { cwd: project.root });
    return spawnSync(process.execPath, [SCRIPT], { cwd: project.root, encoding: 'utf8' });
  } finally {
    project.remove();
  }
}

test('a line of 100 characters passes', () => {
  assert.equal(check('a.ts', `ok\n${'x'.repeat(100)}\n`).status, 0);
});

test('a line of 101 characters fails, and the error gives the file and the line', () => {
  const { status, stderr } = check('a.ts', `ok\n${'x'.repeat(101)}\n`);
  assert.equal(status, 1);
  assert.match(stderr, /a\.ts:2 has 101 characters/);
});

test('a settings file is checked', () => {
  assert.equal(check('settings.json', `"${'x'.repeat(101)}"`).status, 1);
});

test('an emoji is one character', () => {
  assert.equal(check('a.ts', '🏢'.repeat(100)).status, 0);
});

test('Markdown and package-lock.json are not checked', () => {
  assert.equal(check('README.md', 'x'.repeat(200)).status, 0);
  assert.equal(check('package-lock.json', 'x'.repeat(200)).status, 0);
});
