// Describes the shape of JSON data. One spec gives the check at run time and the TypeScript type.

interface Modifiers {
  // The value can be null.
  readonly nullable?: boolean;
  // The field can be missing.
  readonly optional?: boolean;
}
export interface StringSpec extends Modifiers {
  readonly type: 'string';
  readonly values?: readonly string[];
}
export interface NumberSpec extends Modifiers {
  readonly type: 'integer' | 'number';
  readonly min?: number;
  readonly equals?: number;
}
interface SimpleSpec extends Modifiers {
  readonly type: 'boolean' | 'date' | 'datetime' | 'anything';
}
interface ArraySpec extends Modifiers {
  readonly type: 'array';
  readonly items: Spec;
}
export interface ObjectSpec extends Modifiers {
  readonly type: 'object';
  readonly fields: Fields;
  // The object can have more fields than the spec, for example in the answer of an API.
  readonly moreFields?: boolean;
}
type Fields = Readonly<Record<string, Spec>>;
export type ScalarSpec = StringSpec | NumberSpec | SimpleSpec;
export type Spec = ScalarSpec | ArraySpec | ObjectSpec;

type OptionalKeys<F> = {
  [K in keyof F]: F[K] extends { optional: true } ? K : never;
}[keyof F];
type ObjectOf<F> = {
  -readonly [K in Exclude<keyof F, OptionalKeys<F>>]: Infer<F[K]>;
} & { -readonly [K in OptionalKeys<F>]?: Infer<F[K]> };
type ValueOf<S> = S extends { type: 'string'; values: readonly (infer V)[] }
  ? V
  : S extends { type: 'string' | 'date' | 'datetime' }
    ? string
    : S extends { type: 'integer' | 'number' }
      ? number
      : S extends { type: 'boolean' }
        ? boolean
        : S extends { type: 'array'; items: infer I }
          ? Infer<I>[]
          : S extends { type: 'object'; fields: infer F }
            ? ObjectOf<F>
            : unknown;

// The TypeScript type of the values that agree with a spec.
export type Infer<S> = S extends { nullable: true } ? ValueOf<S> | null : ValueOf<S>;

export const text = { type: 'string' } as const;
export const flag = { type: 'boolean' } as const;
export const integer = { type: 'integer' } as const;
export const count = { type: 'integer', min: 0 } as const;
export const amount = { type: 'number', min: 0 } as const;
export const date = { type: 'date' } as const;
export const datetime = { type: 'datetime' } as const;
export const anything = { type: 'anything' } as const;

export const oneOf = <const V extends readonly string[]>(values: V) =>
  ({ type: 'string', values }) as const;
export const array = <const I extends Spec>(items: I) => ({ type: 'array', items }) as const;
export const object = <const F extends Fields>(fields: F) => ({ type: 'object', fields }) as const;
// An object from an outside source. Fields that the spec does not have are permitted.
export const openObject = <const F extends Fields>(fields: F) =>
  ({ type: 'object', fields, moreFields: true }) as const;

export const nullable = <const S extends Spec>(spec: S) => ({ ...spec, nullable: true }) as const;
export const optional = <const S extends Spec>(spec: S) => ({ ...spec, optional: true }) as const;
// A field that can be missing or null.
export const maybe = <const S extends Spec>(spec: S) => optional(nullable(spec));
