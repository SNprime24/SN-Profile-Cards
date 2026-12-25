// Fails on an import cycle between the files and folders in src/.

import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

type Graph = Map<string, Set<string>>;

// Returns the .ts files that a file imports with a relative path. Type imports count too.
function importsOf(file: string): string[] {
  return ts
    .preProcessFile(readFileSync(file, 'utf8'))
    .importedFiles.filter(({ fileName }) => fileName.startsWith('.'))
    .map(({ fileName }) => path.resolve(path.dirname(file), fileName.replace(/\.js$/, '.ts')));
}

// Finds the folder that contains both files, and returns the two entries of it that contain them.
function entriesOf(from: string, to: string): [string, string] {
  const [a, b] = [from.split(path.sep), to.split(path.sep)];
  const depth = a.findIndex((part, index) => part !== b[index]) + 1;
  return [a.slice(0, depth).join('/'), b.slice(0, depth).join('/')];
}

// Two folders that import from each other make a cycle, also if the files are different.
function buildGraph(src: string): Graph {
  const graph: Graph = new Map();
  for (const name of readdirSync(src, { recursive: true, encoding: 'utf8' })) {
    if (!name.endsWith('.ts')) continue;
    for (const target of importsOf(path.join(src, name))) {
      const [from, to] = entriesOf(name, path.relative(src, target));
      graph.set(from, (graph.get(from) ?? new Set()).add(to));
    }
  }
  return graph;
}

function findCycles(graph: Graph): string[][] {
  const cycles: string[][] = [];
  const done = new Set<string>();
  const visit = (node: string, trail: readonly string[]): void => {
    const start = trail.indexOf(node);
    if (start >= 0) cycles.push([...trail.slice(start), node]);
    if (start >= 0 || done.has(node)) return;
    for (const next of graph.get(node) ?? []) visit(next, [...trail, node]);
    done.add(node);
  };
  // Sort the names, so the output does not depend on the order of the files on the disk.
  for (const node of [...graph.keys()].sort()) visit(node, []);
  return cycles;
}

const src = path.resolve('src');
const cycles = existsSync(src) ? findCycles(buildGraph(src)) : [];
for (const cycle of cycles) {
  console.error(`Import cycle: ${cycle.join(' -> ')}. Move the common code to a shared folder.`);
}
if (cycles.length > 0) process.exitCode = 1;
