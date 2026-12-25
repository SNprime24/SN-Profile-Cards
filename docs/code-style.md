# Code style

These rules make the code easier to read. Install the tools with `npm install`, then run all checks:

```bash
npm run check
```

The `Check` workflow runs the same command on each PR and each push to `main`. To correct the format, run `npm run format`.

| Command | What it checks |
| --- | --- |
| `npm run typecheck` | The types, with the strict compiler options in `tsconfig.json` |
| `npm run lint` | The folder gates, the type rules and the line length |
| `npm run format:check` | The Prettier format |
| `npm run cycles` | The import cycles in `src/` |
| `npm test` | The tests, which also show that each rule finds wrong code |

A review checks rules 2 and 3. No command checks them.

## 1. Line length

A line has a maximum of 100 characters. This rule applies to code, `.json` and `.yml` files. It does not apply to Markdown, `package-lock.json` or the SVG cards. Long texts have no exception. Split them:

```ts
const ANIMATION =
  '@keyframes wave{50%{transform:scaleX(.68)}}' +
  '.flag{animation:wave 1.4s ease-in-out infinite}';
```

`npm run lint` checks the line length. The check is in `tools/check-line-length.ts`.

## 2. Header comment

Each code file starts with a comment of one or two lines that says what the file does:

```ts
// Finds free places for labels, so that they do not cover each other.
```

## 3. Named constants

Use named constants, not unexplained numbers, for sizes, colours and limits:

```ts
const MAX_FIREFLIES = 40; // correct
for (let i = 0; i < Math.min(count, MAX_FIREFLIES); i++) {}

for (let i = 0; i < Math.min(count, 40); i++) {} // wrong
```

The points of one shape can stay as numbers, for example in `path('M3 -10l4 -5', …)`. A name for each point does not make a drawing easier to read.

## 4. Folder gates

Each folder inside `src/` has an `index.ts`. This file is the gate of the folder: it exports only what other folders can use.

```ts
import { renderCodeforces } from './codeforces/index.ts'; // correct
import { drawTrees } from './codeforces/trees.ts'; // error: goes around the gate
```

- Code outside a folder imports only from the `index.ts` of that folder.
- A file does not import from the `index.ts` of its own folder. Import the file directly.
- A file does not import anything from a parent folder, also not a type.
- A folder can import from a sibling folder, through the `index.ts` and in one direction only.
- A gate exports by name. Do not use `export *`.
- An `index.ts` has only exports.
- Make a folder only when it has 2 or more files, and do not count `index.ts`. This is advice, with no check.
- A test and a tool can import an internal file.

The rules are in `tools/eslint/gates.ts` and `eslint.config.mjs`.

## 5. Import cycles

Imports go in one direction. If `child1` imports from `child2`, then `child2` must not import from `child1`. This also applies through a third folder, and to files in the same folder. A type import counts too.

If two folders need each other, move the common code to a shared folder. The check is in `tools/check-cycles.ts`. It prints each cycle, for example `Import cycle: cards -> shared -> cards`.

## 6. Types

- Do not use `any`, `@ts-ignore`, `@ts-expect-error` or `!`.
- Give data from an API or a file the type `unknown`. Then check it with a spec from `src/spec/` to get its type.
- An `eslint-disable` comment has no effect, and the lint fails on it.

One spec gives the check at run time and the TypeScript type:

```ts
const USER = openObject({ name: text, rating: maybe(integer) });
const user = parse(answer, USER, 'the answer changed'); // { name: string; rating?: number | null }
```

## 7. Imports and packages

Write the `.ts` extension in imports. Node runs the `.ts` files directly, so there is no build. Use only syntax that Node can remove, for example no `enum`.

Do not add a package to `dependencies`. The profile workflow runs the code with no `npm install`. The packages in `devDependencies` are only for the checks.
