import assert from 'node:assert/strict';
import { test } from 'node:test';

import { formatProblems } from '../scripts/lint.js';

test('clean text has no format problems', () => {
  assert.deepEqual(formatProblems('a.js', 'const a = 1;\n'), []);
});

test('lint finds CRLF, a missing last newline, end spaces and tab indents', () => {
  assert.deepEqual(formatProblems('a.js', 'a \r\n\tb'), [
    'a.js: uses CRLF line ends, use LF',
    'a.js: no newline at the end',
    'a.js:1: space at the end of the line',
    'a.js:2: tab indent, use spaces',
  ]);
});
