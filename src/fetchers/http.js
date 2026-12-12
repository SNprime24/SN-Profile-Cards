// Shared HTTP helpers for the fetchers: a timeout, and a retry for temporary problems.

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// A problem that can go away, for example a timeout or a rate limit.
export class TemporaryError extends Error {}

// Runs one request. A network error, a timeout, HTTP 429 and HTTP 5xx are temporary problems.
export async function request(url, init, { fetch, timeoutMs = 30_000 }) {
  let response;
  try {
    response = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  } catch (err) {
    throw new TemporaryError(`${new URL(url).host}: ${err.name === 'TimeoutError' ? `no answer in ${timeoutMs} ms` : err.message}`);
  }
  if (response.status === 429 || response.status >= 500) {
    throw new TemporaryError(`${new URL(url).host}: HTTP ${response.status}`);
  }
  return response;
}

// Runs `task` again when it fails with a TemporaryError.
export async function withRetry(task, { retries = 1, retryAfterMs = 3_000, wait = sleep } = {}) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await task();
    } catch (err) {
      if (!(err instanceof TemporaryError) || attempt >= retries) throw err;
      await wait(retryAfterMs);
    }
  }
}
