// The gate of the specs, which describe the shape of JSON data.

export { findProblems, matches, parse } from './check.ts';
export {
  amount,
  anything,
  array,
  count,
  date,
  datetime,
  flag,
  type Infer,
  integer,
  maybe,
  nullable,
  object,
  oneOf,
  openObject,
  optional,
  type Spec,
  text,
} from './spec.ts';
