// Checks a value against a spec at run time.

import type { Infer, NumberSpec, ObjectSpec, ScalarSpec, Spec, StringSpec } from './spec.ts';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DATETIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isTime = (value: unknown, pattern: RegExp): boolean =>
  typeof value === 'string' && pattern.test(value) && !Number.isNaN(Date.parse(value));

function stringProblem(value: unknown, { values }: StringSpec): string | null {
  if (typeof value !== 'string') return 'must be a string';
  return values && !values.includes(value) ? `must be one of ${values.join(', ')}` : null;
}

function numberProblem(value: unknown, { type, min, equals }: NumberSpec): string | null {
  if (typeof value !== 'number' || !Number.isFinite(value))
    return type === 'integer' ? 'must be an integer' : 'must be a number';
  if (type === 'integer' && !Number.isInteger(value)) return 'must be an integer';
  if (min !== undefined && value < min) return `must be ${min} or more`;
  return equals !== undefined && value !== equals ? `must be ${equals}` : null;
}

function scalarProblem(value: unknown, spec: ScalarSpec): string | null {
  switch (spec.type) {
    case 'string':
      return stringProblem(value, spec);
    case 'integer':
    case 'number':
      return numberProblem(value, spec);
    case 'boolean':
      return typeof value === 'boolean' ? null : 'must be a boolean';
    case 'date':
      return isTime(value, DATE) ? null : 'must be a date (YYYY-MM-DD)';
    case 'datetime':
      return isTime(value, DATETIME) ? null : 'must be a UTC time (YYYY-MM-DDTHH:MM:SSZ)';
    case 'anything':
      return null;
  }
}

function fieldProblems(value: Record<string, unknown>, spec: ObjectSpec, path: string): string[] {
  const unknownFields = Object.keys(value)
    .filter((key) => !spec.moreFields && !Object.hasOwn(spec.fields, key))
    .map((key) => `${path}.${key}: unknown field`);
  const wrongFields = Object.entries(spec.fields).flatMap(([key, field]) => {
    if (Object.hasOwn(value, key)) return findProblems(value[key], field, `${path}.${key}`);
    return field.optional ? [] : [`${path}.${key}: missing field`];
  });
  return [...unknownFields, ...wrongFields];
}

// Returns the list of problems in a value. An empty list means that the value agrees with the spec.
export function findProblems(value: unknown, spec: Spec, path = '$'): string[] {
  if (spec.type === 'anything') return [];
  if (value === null) return spec.nullable ? [] : [`${path}: must not be null`];
  const wrong = (problem: string) => [`${path}: ${problem}, got ${JSON.stringify(value)}`];
  if (spec.type === 'array') {
    if (!Array.isArray(value)) return wrong('must be an array');
    return value.flatMap((item, i) => findProblems(item, spec.items, `${path}[${i}]`));
  }
  if (spec.type === 'object') {
    return isRecord(value) ? fieldProblems(value, spec, path) : wrong('must be an object');
  }
  const problem = scalarProblem(value, spec);
  return problem === null ? [] : wrong(problem);
}

export function matches<const S extends Spec>(value: unknown, spec: S): value is Infer<S> {
  return findProblems(value, spec).length === 0;
}

// Returns the value with its type. A value that does not agree with the spec gives an error,
// which starts with `message`.
export function parse<const S extends Spec>(value: unknown, spec: S, message: string): Infer<S> {
  if (matches(value, spec)) return value;
  throw new Error(`${message}:\n${findProblems(value, spec).join('\n')}`);
}
