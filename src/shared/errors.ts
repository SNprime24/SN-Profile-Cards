// A helper to read the message of an error.

export const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);
