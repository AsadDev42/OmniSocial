// Shared HTTP error type (Phase 5). Services throw; the central error
// middleware renders the standard { error: { code, message } } envelope.
// Module-local error classes from earlier phases (AiError, PaymentError)
// carry the same code/httpStatus shape and are recognised by the middleware
// without importing this class.

export class HttpError extends Error {
  constructor(
    readonly code: string,
    readonly httpStatus: number,
    message: string,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export function isHttpError(err: unknown): err is HttpError {
  return (
    err instanceof Error &&
    typeof (err as { httpStatus?: unknown }).httpStatus === "number" &&
    typeof (err as { code?: unknown }).code === "string"
  );
}
