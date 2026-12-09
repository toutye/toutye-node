import { ConnectionError, ToutyeError, errorFor } from "./errors";
import { VERSION } from "./version";

export interface ClientOptions {
  /** Your API key. Defaults to the TOUTYE_API_KEY environment variable. */
  apiKey?: string;
  /** Defaults to https://api.toutye.com. Staging: https://api.staging.toutye.com. */
  baseUrl?: string;
  /** Milliseconds to wait for each attempt. Default 30000. */
  timeout?: number;
  /** Retries after a 429, a 5xx or a connection error. Default 2. */
  maxRetries?: number;
  /** A fetch implementation. Defaults to the global fetch (Node 18+). */
  fetch?: typeof fetch;
  /** @internal Used by the tests to skip real waits. */
  sleep?: (ms: number) => Promise<void>;
}

/** Options for one call. */
export interface RequestOptions {
  /** For messages.send and messages.sendBatch: the same key sends once. Generated when not given. */
  idempotencyKey?: string;
  timeout?: number;
  maxRetries?: number;
  signal?: AbortSignal;
}

export type Query = Record<string, string | number | boolean | Date | null | undefined>;

export interface Request {
  method: "GET" | "POST" | "PATCH" | "DELETE";
  path: string;
  query?: Query;
  body?: unknown;
  raw?: { data: BodyInit; contentType: string };
  headers?: Record<string, string>;
  options?: RequestOptions;
}

const DEFAULT_BASE_URL = "https://api.toutye.com";
const MAX_RETRY_AFTER_S = 60;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Seconds from a Retry-After header (seconds or an HTTP date), or null. */
export function parseRetryAfter(value: string | null): number | null {
  if (!value) return null;
  const n = Number(value);
  if (Number.isFinite(n)) return Math.max(0, n);
  const at = Date.parse(value);
  return Number.isNaN(at) ? null : Math.max(0, (at - Date.now()) / 1000);
}

/** Wait before retry n (0-based): 0.5 s, 1 s, 2 s ... at most 8 s, less up to a quarter at random. */
export function backoff(attempt: number): number {
  const base = Math.min(500 * 2 ** attempt, 8000);
  return base * (1 - Math.random() * 0.25);
}

export const toIso = (v: string | Date): string => (v instanceof Date ? v.toISOString() : v);

export class Core {
  readonly apiKey: string;
  readonly baseUrl: string;
  readonly timeout: number;
  readonly maxRetries: number;
  private readonly fetchImpl: typeof fetch;
  private readonly sleep: (ms: number) => Promise<void>;

  constructor(options: ClientOptions = {}) {
    const apiKey = options.apiKey ?? (typeof process !== "undefined" ? process.env.TOUTYE_API_KEY : undefined);
    if (!apiKey) throw new ToutyeError("Give an API key, or set TOUTYE_API_KEY.");
    this.apiKey = apiKey;
    this.baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
    this.timeout = options.timeout ?? 30_000;
    this.maxRetries = options.maxRetries ?? 2;
    const f = options.fetch ?? globalThis.fetch;
    if (!f) throw new ToutyeError("No fetch: use Node 18 or later, or pass options.fetch.");
    this.fetchImpl = f;
    this.sleep = options.sleep ?? sleep;
  }

  url(path: string, query?: Query): string {
    const u = new URL(this.baseUrl + path);
    for (const [k, v] of Object.entries(query ?? {})) {
      if (v === undefined || v === null) continue;
      u.searchParams.set(k, v instanceof Date ? v.toISOString() : String(v));
    }
    return u.toString();
  }

  async request<T>(req: Request): Promise<T> {
    const headers: Record<string, string> = {
      authorization: `Bearer ${this.apiKey}`,
      "user-agent": `toutye-node/${VERSION}`,
      accept: "application/json",
      ...req.headers,
    };
    let body: BodyInit | undefined;
    if (req.raw) {
      headers["content-type"] = req.raw.contentType;
      body = req.raw.data;
    } else if (req.body !== undefined) {
      headers["content-type"] = "application/json";
      body = JSON.stringify(req.body);
    }
    // A retry must never do a thing twice: only reads, deletes and keyed POSTs are retried.
    const retryable = req.method === "GET" || req.method === "DELETE" || "idempotency-key" in headers;
    const maxRetries = req.options?.maxRetries ?? this.maxRetries;
    const timeout = req.options?.timeout ?? this.timeout;
    const url = this.url(req.path, req.query);

    for (let attempt = 0; ; attempt++) {
      const canRetry = retryable && attempt < maxRetries;
      const signals = [AbortSignal.timeout(timeout), ...(req.options?.signal ? [req.options.signal] : [])];
      let res: Response;
      try {
        res = await this.fetchImpl(url, { method: req.method, headers, body, signal: anySignal(signals) });
      } catch (e) {
        if (req.options?.signal?.aborted) throw e;
        if (canRetry) {
          await this.sleep(backoff(attempt));
          continue;
        }
        const why = (e as Error)?.name === "TimeoutError" ? `No answer within ${timeout} ms.` : `Could not reach ${this.baseUrl}: ${(e as Error)?.message ?? e}`;
        throw new ConnectionError(why);
      }
      const text = await res.text();
      let data: unknown = undefined;
      if (text) {
        try {
          data = JSON.parse(text);
        } catch {
          data = text;
        }
      }
      if (res.ok) return data as T;
      const retryAfter = parseRetryAfter(res.headers.get("retry-after"));
      if (canRetry && (res.status === 429 || res.status >= 500)) {
        await this.sleep(retryAfter !== null ? Math.min(retryAfter, MAX_RETRY_AFTER_S) * 1000 : backoff(attempt));
        continue;
      }
      throw errorFor(res.status, typeof data === "object" ? data : { error: { message: typeof data === "string" && data ? data : undefined } }, res.headers, retryAfter);
    }
  }
}

function anySignal(signals: AbortSignal[]): AbortSignal {
  if (signals.length === 1) return signals[0]!;
  const any = (AbortSignal as unknown as { any?: (s: AbortSignal[]) => AbortSignal }).any;
  if (any) return any(signals);
  const ctrl = new AbortController();
  for (const s of signals) {
    if (s.aborted) {
      ctrl.abort(s.reason);
      break;
    }
    s.addEventListener("abort", () => ctrl.abort(s.reason), { once: true });
  }
  return ctrl.signal;
}
