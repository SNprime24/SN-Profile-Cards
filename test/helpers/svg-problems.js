// Returns the problems in an SVG text: wrong nesting, missing values, or parts that GitHub blocks.
export function svgProblems(svg) {
  const problems = [];
  const open = [];
  for (const [, close, name, rest] of svg.matchAll(/<(\/?)([a-zA-Z]+)([^>]*)>/g)) {
    if (close) {
      const expected = open.pop();
      if (expected !== name) problems.push(`</${name}> closes <${expected}>`);
    } else if (!rest.endsWith('/')) open.push(name);
  }
  if (open.length > 0) problems.push(`not closed: ${open.join(', ')}`);
  const bad = svg.match(/NaN|undefined|null|Infinity|\[object/);
  if (bad) problems.push(`bad value: ${svg.slice(Math.max(0, bad.index - 40), bad.index + 20)}`);
  if (/<script|<foreignObject|<image|\son\w+=|href=/i.test(svg)) problems.push('a script, a link or an outside image');
  for (const [, id] of svg.matchAll(/url\(#([\w-]+)\)/g)) {
    if (!svg.includes(`id="${id}"`)) problems.push(`no element with the id ${id}`);
  }
  return problems;
}
