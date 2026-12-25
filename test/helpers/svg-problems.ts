// Finds the problems in an SVG text: wrong nesting, missing values, or parts that GitHub blocks.

const TAG = /<(\/?)([a-zA-Z]+)([^>]*)>/g;
const BAD_VALUE = /NaN|undefined|null|Infinity|\[object/;
const BLOCKED = /<script|<foreignObject|<image|\son\w+=|href=/i;

export function svgProblems(svg: string): string[] {
  const problems: string[] = [];
  const open: string[] = [];
  for (const [, close, name = '', rest = ''] of svg.matchAll(TAG)) {
    if (close) {
      const expected = open.pop() ?? 'nothing';
      if (expected !== name) problems.push(`</${name}> closes <${expected}>`);
    } else if (!rest.endsWith('/')) open.push(name);
  }
  if (open.length > 0) problems.push(`not closed: ${open.join(', ')}`);
  const bad = BAD_VALUE.exec(svg);
  if (bad) {
    problems.push(`bad value: ${svg.slice(Math.max(0, bad.index - 40), bad.index + 20)}`);
  }
  if (BLOCKED.test(svg)) problems.push('a script, a link or an outside image');
  for (const [, id = ''] of svg.matchAll(/url\(#([\w-]+)\)/g)) {
    if (!svg.includes(`id="${id}"`)) problems.push(`no element with the id ${id}`);
  }
  return problems;
}
