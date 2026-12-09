/** Every error the library throws is a ToutyeError. */
export class ToutyeError extends Error {
  /** The HTTP status, or null when no answer came back. */
  readonly status: number | null;
  /** The API's stable error code, like `to_missing` or `rate_limited`. */
  readonly code: string | null;
  /** The request field at fault, when there is one. */
  readonly field: string | null;
  /** The request id, when the API sends one (`X-Request-Id`). */
  readonly requestId: string | null;

  constructor(message: string, init: { status?: number | null; code?: string | null; field?: string | null; requestId?: string | null } = {}) {
    super(message);
    this.name = new.target.name;
    this.status = init.status ?? null;
    this.code = init.code ?? null;
    this.field = init.field ?? null;
    this.requestId = init.requestId ?? null;
  }
}

/** 400 or 422: the request is not valid, or was refused after checking. */
export class ValidationError extends ToutyeError {}
/** 401: no API key, or a key that is not valid. */
export class AuthenticationError extends ToutyeError {}
/** 403: the key may not do this. */
export class PermissionError extends ToutyeError {}
/** 404: not found in your account. */
export class NotFoundError extends ToutyeError {}
/** 409: the item is not in a state that allows this. */
export class ConflictError extends ToutyeError {}
/** 429: too many requests; wait `retryAfter` seconds. */
export class RateLimitError extends ToutyeError {
  /** Seconds to wait, from the Retry-After header, when sent. */
  readonly retryAfter: number | null;
  constructor(message: string, init: ConstructorParameters<typeof ToutyeError>[1] & { retryAfter?: number | null } = {}) {
    super(message, init);
    this.retryAfter = init.retryAfter ?? null;
  }
}
/** 5xx: Toutye could not answer. */
export class ServerError extends ToutyeError {}
/** The API could not be reached, or did not answer in time. */
export class ConnectionError extends ToutyeError {}
/** A webhook delivery whose signature or timestamp does not check out. */
export class SignatureError extends ToutyeError {}

/** The error for an HTTP answer that is not 2xx. */
export function errorFor(
  status: number,
  body: unknown,
  headers: { get(name: string): string | null },
  retryAfter: number | null,
): ToutyeError {
  const e = (body as { error?: { code?: unknown; message?: unknown; field?: unknown } } | null)?.error;
  const message = typeof e?.message === "string" ? e.message : `HTTP ${status}`;
  const init = {
    status,
    code: typeof e?.code === "string" ? e.code : null,
    field: typeof e?.field === "string" ? e.field : null,
    requestId: headers.get("x-request-id"),
  };
  if (status === 400 || status === 422) return new ValidationError(message, init);
  if (status === 401) return new AuthenticationError(message, init);
  if (status === 403) return new PermissionError(message, init);
  if (status === 404) return new NotFoundError(message, init);
  if (status === 409) return new ConflictError(message, init);
  if (status === 429) return new RateLimitError(message, { ...init, retryAfter });
  if (status >= 500) return new ServerError(message, init);
  return new ToutyeError(message, init);
}
