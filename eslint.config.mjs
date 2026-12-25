// The lint rules. docs/code-style.md describes them.
import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';
import { gates } from './tools/eslint/gates.ts';

export default defineConfig(
  globalIgnores(['out/']),
  {
    // A comment cannot turn a rule off. A comment that tries gives a warning,
    // and --max-warnings 0 fails.
    linterOptions: { noInlineConfig: true },
  },
  {
    files: ['**/*.ts'],
    extends: [js.configs.recommended, tseslint.configs.strictTypeChecked],
    languageOptions: { parserOptions: { projectService: true } },
    rules: {
      '@typescript-eslint/ban-ts-comment': [
        'error',
        { 'ts-ignore': true, 'ts-expect-error': true, 'ts-nocheck': true, 'ts-check': false },
      ],
      // The cards write many numbers into SVG text.
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      '@typescript-eslint/no-floating-promises': [
        'error',
        {
          allowForKnownSafeCalls: [
            { from: 'package', name: ['test', 'describe'], package: 'node:test' },
          ],
        },
      ],
    },
  },
  {
    files: ['src/**/*.ts'],
    plugins: { gates },
    rules: {
      'gates/folder-has-gate': 'error',
      'gates/import-through-gate': 'error',
      'no-restricted-syntax': [
        'error',
        { selector: 'ExportAllDeclaration', message: 'Export by name. Do not use `export *`.' },
      ],
    },
  },
  {
    // The gates of the folders inside src/.
    files: ['src/*/**/index.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        { selector: 'ExportAllDeclaration', message: 'Export by name. Do not use `export *`.' },
        {
          selector: 'Program > :not(ExportNamedDeclaration[source], ExportAllDeclaration)',
          message: "A gate has only exports, for example: export { name } from './file.ts'.",
        },
      ],
    },
  },
);
