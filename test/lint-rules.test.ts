// Tests that each lint rule finds wrong code, and does not refuse correct code.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { ESLint } from 'eslint';
import { makeProject, type Project } from './helpers/project.ts';

const REPO = path.resolve(import.meta.dirname, '..');
const GATE = 'gates/import-through-gate';
const SYNTAX = 'no-restricted-syntax';

// One project with correct and wrong files. Each wrong file breaks one rule.
const FILES = {
  'tsconfig.json': readFileSync(path.join(REPO, 'tsconfig.json'), 'utf8'),
  'src/index.ts': "import { a } from './good/index.ts';\nexport default { name: 'bot', a };\n",
  'src/root-file.ts': 'export const rootFile = 1;\nexport type RootType = number;\n',
  'src/shared/index.ts': "export { shared } from './shared.ts';\n",
  'src/shared/shared.ts': 'export const shared = 1;\n',
  'src/good/index.ts': "export { a } from './a.ts';\nexport type { B } from './b.ts';\n",
  'src/good/a.ts':
    "import type { B } from './b.ts';\nimport { shared } from '../shared/index.ts';\n" +
    'export const a: B = shared;\n',
  'src/good/b.ts': 'export type B = number;\n',
  'src/good/sub/index.ts': "export { c } from './c.ts';\n",
  'src/good/sub/c.ts': 'export const c = 1;\n',

  'src/around-import.ts': "import { a } from './good/a.ts';\nexport const x = a;\n",
  'src/around-export.ts': "export { a } from './good/a.ts';\n",
  'src/around-dynamic.ts': "export const x = import('./good/a.ts');\n",
  'src/around-type.ts': "export type X = import('./good/b.ts').B;\n",
  'src/around-deep-gate.ts': "import { c } from './good/sub/index.ts';\nexport const x = c;\n",
  'src/around-js-name.ts': "import { a } from './good/a.js';\nexport const x = a;\n",

  'src/own/index.ts': "export { x } from './own-gate.ts';\nexport { y } from './parent-gate.ts';\n",
  'src/own/own-gate.ts': "import { y } from './index.ts';\nexport const x = y;\n",
  'src/own/parent-gate.ts': "import bot from '../index.ts';\nexport const y = bot.a;\n",

  'src/parent/index.ts': "export { x } from './file.ts';\nexport type { X } from './type.ts';\n",
  'src/parent/file.ts': "import { rootFile } from '../root-file.ts';\nexport const x = rootFile;\n",
  'src/parent/type.ts':
    "import type { RootType } from '../root-file.ts';\nexport type X = RootType;\n",
  'src/parent/sub/index.ts': "export { y } from './deep.ts';\n",
  'src/parent/sub/deep.ts': "import { x } from '../file.ts';\nexport const y = x;\n",
  'src/parent/sibling-file.ts':
    "import { shared } from '../shared/shared.ts';\nexport const z = shared;\n",

  'src/star/index.ts': "export * from './a.ts';\n",
  'src/star/a.ts': 'export const a = 1;\n',
  'src/star-root.ts': "export * from './root-file.ts';\n",
  'src/logic/index.ts': 'export const logic = 1;\n',
  'src/no-gate/a.ts': 'export const a = 1;\n',
  'src/no-parent-gate/sub/index.ts': "export { a } from './a.ts';\n",
  'src/no-parent-gate/sub/a.ts': 'export const a = 1;\n',

  'src/any.ts': 'export const x: any = 1;\n',
  'src/unsafe.ts': "export const x: string = JSON.parse('1');\n",
  'src/non-null.ts': 'export const f = (x: string | null): string => x!;\n',
  'src/ts-ignore.ts': '// @ts-ignore\nexport const x: string = 1;\n',
  'src/ts-expect-error.ts': '// @ts-expect-error: a reason\nexport const x: string = 1;\n',
  'src/disable.ts':
    '// eslint-disable-next-line @typescript-eslint/no-explicit-any\nexport const x: any = 1;\n',
};

// The rules that must report an error in each wrong file.
const WRONG: Readonly<Record<string, string>> = {
  'src/around-import.ts': GATE,
  'src/around-export.ts': GATE,
  'src/around-dynamic.ts': GATE,
  'src/around-type.ts': GATE,
  'src/around-deep-gate.ts': GATE,
  'src/around-js-name.ts': GATE,
  'src/own/own-gate.ts': GATE,
  'src/own/parent-gate.ts': GATE,
  'src/parent/file.ts': GATE,
  'src/parent/type.ts': GATE,
  'src/parent/sub/deep.ts': GATE,
  'src/parent/sibling-file.ts': GATE,
  'src/star/index.ts': SYNTAX,
  'src/star-root.ts': SYNTAX,
  'src/logic/index.ts': SYNTAX,
  'src/no-gate/a.ts': 'gates/folder-has-gate',
  'src/no-parent-gate/sub/a.ts': 'gates/folder-has-gate',
  'src/any.ts': '@typescript-eslint/no-explicit-any',
  'src/unsafe.ts': '@typescript-eslint/no-unsafe-assignment',
  'src/non-null.ts': '@typescript-eslint/no-non-null-assertion',
  'src/ts-ignore.ts': '@typescript-eslint/ban-ts-comment',
  'src/ts-expect-error.ts': '@typescript-eslint/ban-ts-comment',
  'src/disable.ts': '@typescript-eslint/no-explicit-any',
};

const CORRECT = [
  'src/index.ts',
  'src/root-file.ts',
  'src/shared/index.ts',
  'src/shared/shared.ts',
  'src/good/index.ts',
  'src/good/a.ts',
  'src/good/b.ts',
  'src/good/sub/index.ts',
  'src/good/sub/c.ts',
];

describe('lint rules', () => {
  let project: Project;
  const found = new Map<string, (string | null)[]>();

  before(async () => {
    project = makeProject(FILES);
    const eslint = new ESLint({
      cwd: project.root,
      overrideConfigFile: path.join(REPO, 'eslint.config.mjs'),
    });
    for (const { filePath, messages } of await eslint.lintFiles(['src'])) {
      const name = path.relative(project.root, filePath).replaceAll(path.sep, '/');
      found.set(
        name,
        messages.filter(({ severity }) => severity === 2).map(({ ruleId }) => ruleId),
      );
    }
  });

  after(() => {
    project.remove();
  });

  for (const [file, rule] of Object.entries(WRONG)) {
    test(`${file} breaks ${rule}`, () => {
      assert.ok(found.get(file)?.includes(rule), `Found: ${JSON.stringify(found.get(file))}`);
    });
  }

  for (const file of CORRECT) {
    test(`${file} is correct`, () => {
      assert.deepEqual(found.get(file), []);
    });
  }
});
