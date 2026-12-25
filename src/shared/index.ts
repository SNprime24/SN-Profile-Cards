// The gate of the shared code: the schema, the config, the theme type and the SVG helpers.

export {
  cardSettings,
  type CardSettings,
  parseConfig,
  type ProfileConfig,
  usernames,
  type View,
  VIEWS,
} from './config.ts';
export { errorMessage } from './errors.ts';
export { itemAt, sumOf } from './list.ts';
export { pick, type Random, seededRandom } from './random.ts';
export {
  type CardEntry,
  DIFFICULTIES,
  type Difficulty,
  isPlatform,
  parseStats,
  type Platform,
  type PlatformData,
  type PlatformEntry,
  type Platforms,
  SCHEMA_VERSION,
  type Stats,
} from './schema.ts';
export {
  type Attributes,
  BOLD,
  circle,
  element,
  ellipse,
  END,
  escapeXml,
  FONT,
  formatDate,
  formatNumber,
  group,
  halo,
  MIDDLE,
  monthName,
  path,
  type Point,
  px,
  rect,
  SEMIBOLD,
  text,
} from './svg.ts';
export type { Theme } from './theme.ts';
export { DAY_MS, dateOf, utcTime } from './time.ts';
