// The lint rules for the folder gates: each folder in src/ has an index.ts, and other folders
// import only from it.

import { existsSync } from 'node:fs';
import path from 'node:path';
import type { ESLint, Rule } from 'eslint';

const GATE = /^index\.[jt]s$/;

// All ways to name another module: import, export from, import() and the type import('...').
const MODULE_NAME = [
  'ImportDeclaration > Literal.source',
  'ExportNamedDeclaration > Literal.source',
  'ExportAllDeclaration > Literal.source',
  'ImportExpression > Literal.source',
  'TSImportType Literal',
].join(', ');

// True if `folder` is `other`, or contains it at any level.
function contains(folder: string, other: string): boolean {
  const relative = path.relative(folder, other);
  return relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
}

type Problem = 'ownGate' | 'parentFolder' | 'aroundGate';

// Returns the error for an import of `target` from a file in `fromFolder`,
// or undefined if it is correct.
function findProblem(fromFolder: string, target: string): Problem | undefined {
  const folder = path.dirname(target);
  const isGate = GATE.test(path.basename(target));
  if (folder === fromFolder) return isGate ? 'ownGate' : undefined;
  if (contains(folder, fromFolder)) return 'parentFolder';
  // Here the target is in a child folder or in a sibling folder.
  return isGate && contains(path.dirname(folder), fromFolder) ? undefined : 'aroundGate';
}

const importThroughGate: Rule.RuleModule = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      ownGate: 'Do not import from the index.ts of your own folder. Import the file directly.',
      parentFolder: 'Do not import from a parent folder. Put shared code in a sibling folder.',
      aroundGate: 'Import from the index.ts of that folder, not from a file inside it.',
    },
  },
  create(context) {
    return {
      [MODULE_NAME](node: Rule.Node) {
        if (
          node.type !== 'Literal' ||
          typeof node.value !== 'string' ||
          !node.value.startsWith('.')
        )
          return;
        const fromFolder = path.dirname(context.filename);
        const messageId = findProblem(fromFolder, path.resolve(fromFolder, node.value));
        if (messageId) context.report({ node, messageId });
      },
    };
  },
};

const folderHasGate: Rule.RuleModule = {
  meta: {
    type: 'problem',
    schema: [],
    messages: { noGate: 'The folder {{folder}} has no index.ts.' },
  },
  create(context) {
    return {
      Program(node) {
        const src = path.join(context.cwd, 'src');
        // Also check the parent folders, because a folder can have only subfolders.
        let folder = path.dirname(context.filename);
        while (folder !== src && contains(src, folder)) {
          if (!existsSync(path.join(folder, 'index.ts'))) {
            const name = path.relative(context.cwd, folder).replaceAll(path.sep, '/');
            context.report({ node, messageId: 'noGate', data: { folder: name } });
          }
          folder = path.dirname(folder);
        }
      },
    };
  },
};

export const gates: ESLint.Plugin = {
  rules: { 'import-through-gate': importThroughGate, 'folder-has-gate': folderHasGate },
};
