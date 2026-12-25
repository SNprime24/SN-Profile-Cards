// Makes a temporary project, so that a test can run a check on it.

import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

export interface Project {
  readonly root: string;
  remove(): void;
}

// Makes a temporary project with the given files. The keys are paths from the project root.
export function makeProject(files: Readonly<Record<string, string>>): Project {
  const root = realpathSync.native(mkdtempSync(path.join(tmpdir(), 'sn-profile-cards-')));
  for (const [name, text] of Object.entries(files)) {
    const file = path.join(root, name);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, text);
  }
  return {
    root,
    remove() {
      rmSync(root, { recursive: true, force: true });
    },
  };
}
