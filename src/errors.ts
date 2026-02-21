/** Base API error with status code and optional raw response. */
export class ApiError extends Error {
  status: number;
  raw: Record<string, unknown>;

  constructor(status: number, message: string, raw?: Record<string, unknown>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.raw = raw ?? {};
  }
}

/** Raised on 401/403 responses. */
export class AuthenticationError extends ApiError {
  constructor(message = 'Authentication failed', raw?: Record<string, unknown>) {
    super(401, message, raw);
    this.name = 'AuthenticationError';
  }
}

/** Raised on 429 responses. */
export class RateLimitError extends ApiError {
  retryAfter: number | undefined;

  constructor(retryAfter?: number, raw?: Record<string, unknown>) {
    super(429, 'Rate limit exceeded', raw);
    this.name = 'RateLimitError';
    this.retryAfter = retryAfter;
  }
}
