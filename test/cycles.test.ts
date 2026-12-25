// Tests that the import cycle check finds each kind of cycle.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { test } from 'node:test';
import { makeProject } from './helpers/project.ts';

const SCRIPT = path.resolve(import.meta.dirname, '../tools/check-cycles.ts');

// Runs the check on a project with the given files in src/.
function check(files: Readonly<Record<string, string>>): { status: number | null; stderr: string } {
  const project = makeProject(
    Object.fromEntries(Object.entries(files).map(([name, text]) => [`src/${name}`, text])),
  );
  try {
    return spawnSync(process.execPath, [SCRIPT], { cwd: project.root, encoding: 'utf8' });
  } finally {
    project.remove();
  }
}

test('imports in one direction pass', () => {
  const { status, stderr } = check({
    'index.ts':
      "import { a } from './a/index.ts';\nimport { b } from './b/index.ts';\n" +
      'export default [a, b];\n',
    'a/index.ts': "export { a } from './a.ts';\n",
    'a/a.ts':
      "import { b } from '../b/index.ts';\nimport { s } from '../shared/index.ts';\n" +
      'export const a = b + s;\n',
    'b/index.ts': "export { b } from './b.ts';\n",
    'b/b.ts': "import { s } from '../shared/index.ts';\nexport const b = s;\n",
    'shared/index.ts': "export { s } from './s.ts';\n",
    'shared/s.ts': 'export const s = 1;\n',
  });
  assert.equal(stderr, '');
  assert.equal(status, 0);
});

test('a project with no src/ passes', () => {
  assert.equal(check({}).status, 0);
});

const CYCLES: Readonly<Record<string, [files: Record<string, string>, error: RegExp]>> = {
  'two siblings that import each other': [
    { 'a/a.ts': "import '../b/index.ts';\n", 'b/b.ts': "import '../a/index.ts';\n" },
    /Import cycle: a -> b -> a\./,
  ],
  'three siblings in a circle': [
    {
      'a/a.ts': "import '../b/index.ts';",
      'b/b.ts': "import '../c/index.ts';",
      'c/c.ts': "import '../a/index.ts';",
    },
    /Import cycle: a -> b -> c -> a\./,
  ],
  'siblings in a nested folder': [
    { 'x/a/a.ts': "import '../b/index.ts';", 'x/b/b.ts': "import '../a/index.ts';" },
    /Import cycle: x\/a -> x\/b -> x\/a\./,
  ],
  'a deep file and a sibling of its parent': [
    { 'a/sub/deep.ts': "import '../../b/index.ts';", 'b/b.ts': "import '../a/index.ts';" },
    /Import cycle: a -> b -> a\./,
  ],
  'two files in one folder': [
    { 'a/one.ts': "import './two.ts';", 'a/two.ts': "import './one.ts';" },
    /Import cycle: a\/one\.ts -> a\/two\.ts -> a\/one\.ts\./,
  ],
  'type, export and dynamic imports': [
    {
      'a/a.ts': "import type { B } from '../b/index.ts';\nexport type A = B;\n",
      'b/b.ts': "export { c } from '../c/index.ts';\n",
      'c/c.ts': "export const c = import('../a/index.ts');\n",
    },
    /Import cycle: a -> b -> c -> a\./,
  ],
  'a type in import() and a .js name': [
    {
      'a/a.ts': "export type A = import('../b/index.js').B;\n",
      'b/b.ts': "import '../a/index.ts';\n",
    },
    /Import cycle: a -> b -> a\./,
  ],
};

for (const [name, [files, error]] of Object.entries(CYCLES)) {
  test(`${name}: fails`, () => {
    const { status, stderr } = check(files);
    assert.match(stderr, error);
    assert.equal(status, 1);
  });
}
