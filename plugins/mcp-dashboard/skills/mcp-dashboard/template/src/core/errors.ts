/** The request was refused before the service was asked. Not counted as usage. */
export class HttpError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

/** The service itself answered with an error. Counted as a failed request. */
export class UpstreamError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : String(e));
export const notFound = (what: string) => new HttpError(`${what} not found`, 404);

/** fetch that throws an UpstreamError unless the service says OK, and gives up after `timeout` ms. */
export async function callService(url: string, init: RequestInit = {}, timeout = 20_000): Promise<Response> {
  const res = await fetch(url, { ...init, signal: AbortSignal.timeout(timeout) });
  if (res.ok) return res;
  const text = (await res.text().catch(() => "")).slice(0, 300);
  throw new UpstreamError(`${new URL(url).hostname} answered ${res.status}${text && `: ${text}`}`, res.status);
}
