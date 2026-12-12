// Structured logger (Phase 5).
// One JSON object per line on stdout/stderr so any log collector can parse
// it, with two safety properties:
//  - secrets are redacted by key name and by value shape (Bearer tokens,
//    JWTs), so a token or password can never reach the log by accident;
//  - request-scoped fields (request id, route, status, duration) are plain
//    data, never raw headers or bodies.
// LOG_LEVEL controls verbosity: debug | info | warn | error (default info).

export type LogLevel = "debug" | "info" | "warn" | "error";

const LEVEL_ORDER: Record<LogLevel, number> = { debug: 10, info: 20, warn: 30, error: 40 };

const SECRET_KEY = /(token|secret|password|passwd|authorization|api[-_]?key|signature)/i;
const BEARER = /Bearer\s+[A-Za-z0-9._~+/=-]+/g;
const JWT_SHAPE = /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{5,}\b/g;

export function redactString(value: string): string {
  return value.replace(BEARER, "Bearer [redacted]").replace(JWT_SHAPE, "[redacted-jwt]");
}

export function redactValue(value: unknown, depth = 0): unknown {
  if (typeof value === "string") return redactString(value);
  if (value instanceof Error) {
    return { name: value.name, message: redactString(value.message) };
  }
  if (Array.isArray(value)) {
    return depth > 4 ? "[array]" : value.map((v) => redactValue(v, depth + 1));
  }
  if (value && typeof value === "object") {
    if (depth > 4) return "[object]";
    const out: Record<string, unknown> = {};
    for (const [key, v] of Object.entries(value as Record<string, unknown>)) {
      out[key] = SECRET_KEY.test(key) ? "[redacted]" : redactValue(v, depth + 1);
    }
    return out;
  }
  return value;
}

export interface Logger {
  debug(message: string, fields?: Record<string, unknown>): void;
  info(message: string, fields?: Record<string, unknown>): void;
  warn(message: string, fields?: Record<string, unknown>): void;
  error(message: string, fields?: Record<string, unknown>): void;
  child(scope: string): Logger;
}

function currentThreshold(): number {
  const level = (process.env.LOG_LEVEL ?? "info").toLowerCase() as LogLevel;
  return LEVEL_ORDER[level] ?? LEVEL_ORDER.info;
}

export function createLogger(scope: string): Logger {
  const write = (level: LogLevel, message: string, fields?: Record<string, unknown>): void => {
    if (LEVEL_ORDER[level] < currentThreshold()) return;
    const line = JSON.stringify({
      time: new Date().toISOString(),
      level,
      scope,
      message: redactString(message),
      ...(fields ? (redactValue(fields) as Record<string, unknown>) : {}),
    });
    if (level === "error" || level === "warn") console.error(line);
    else console.log(line);
  };
  return {
    debug: (m, f) => write("debug", m, f),
    info: (m, f) => write("info", m, f),
    warn: (m, f) => write("warn", m, f),
    error: (m, f) => write("error", m, f),
    child: (childScope) => createLogger(`${scope}:${childScope}`),
  };
}

/** Root logger for boot and process-level messages. */
export const logger = createLogger("api");
