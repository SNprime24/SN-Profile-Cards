// Helpers for UTC times and dates as text.

export const DAY_MS = 86_400_000;
const DATE_LENGTH = 'YYYY-MM-DD'.length;

// 2026-12-15T06:00:00Z, with no milliseconds.
export const utcTime = (time: Date): string => time.toISOString().replace(/\.\d{3}Z$/, 'Z');

// The date at the start of a time: 2026-12-15T06:00:00Z becomes 2026-12-15.
export const dateOf = (time: string): string => time.slice(0, DATE_LENGTH);
