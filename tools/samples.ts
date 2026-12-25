// Writes the sample cards and the gallery to docs/. Run it after a change of the design.
// Run: npm run samples

import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

import { buildGallery, buildSampleCards } from './gallery.ts';

const files = Object.entries({ ...buildSampleCards(), ...buildGallery() });
for (const [path, content] of files) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, content);
}
console.log(`Wrote ${files.length} files to docs/.`);
