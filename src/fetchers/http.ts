// Shared HTTP helpers for the fetchers: a timeout, and a retry for temporary problems.

import { errorMessage } from '../shared/index.ts';

export type Fetch = (url: string, init: RequestInit) => Promise<Response>;
export type Wait = (ms: number) => Promise<void>;

export interface FetcherOptions {
  readonly fetch: Fetch;
  readonly wait?: Wait;
}
// Gets the data of one platform. The caller checks that the data agrees with the schema.
export type Fetcher = (username: string, options: FetcherOptions) => Promise<unknown>;

const TIMEOUT_MS = 30_000;
const RETRY_AFTER_MS = 3_000;
const RETRIES = 1;
const TOO_MANY_REQUESTS = 429;
const SERVER_ERROR = 500;

export const sleep: Wait = (ms) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

// A problem that can go away, for example a timeout or a rate limit.
export class TemporaryError extends Error {}

// Runs one request. A network error, a timeout, HTTP 429 and HTTP 5xx are temporary problems.
export async function request(url: string, init: RequestInit, fetch: Fetch): Promise<Response> {
  const { host } = new URL(url);
  let response: Response;
  try {
    response = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (error) {
    const isTimeout = error instanceof Error && error.name === 'TimeoutError';
    const reason = isTimeout ? `no answer in ${TIMEOUT_MS} ms` : errorMessage(error);
    throw new TemporaryError(`${host}: ${reason}`);
  }
  if (response.status === TOO_MANY_REQUESTS || response.status >= SERVER_ERROR) {
    throw new TemporaryError(`${host}: HTTP ${response.status}`);
  }
  return response;
}

// Reads the JSON of an answer. A page in place of JSON is usually a short block of the server.
export async function readJson(response: Response, message: string): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    throw new TemporaryError(`${message} (HTTP ${response.status})`);
  }
}

// Runs `task` again when it fails with a TemporaryError.
export async function withRetry<T>(task: () => Promise<T>, wait: Wait = sleep): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await task();
    } catch (error) {
      if (!(error instanceof TemporaryError) || attempt >= RETRIES) throw error;
      await wait(RETRY_AFTER_MS);
    }
  }
}
