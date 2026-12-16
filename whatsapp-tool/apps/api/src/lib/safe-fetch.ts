// Guarded outbound fetch for store addresses typed into the dashboard.
//
// "Connect your store" means the server requests whatever address the owner
// enters, so by default the guard refuses anything that could reach the
// server's own network: localhost, private ranges, link-local (cloud metadata)
// and anything a hostname resolves to inside those ranges. Redirects are
// followed manually and re-checked on every hop. Each call also has a hard
// timeout and a response-size cap.
//
// Residual risk: the hostname is resolved once here and again by fetch, so a
// DNS-rebinding host could in theory answer differently the second time. The
// caller is the authenticated owner, which is why this is a guard rail and not
// a sandbox.

import { lookup } from "node:dns/promises";
import net from "node:net";
import type { FetchLike } from "../store/store.backend";
import { createLogger } from "./logger";

const log = createLogger("safe-fetch");
const RETRYABLE_STATUS: ReadonlySet<number> = new Set([429, 502, 503, 504]);
const SENSITIVE_REDIRECT_HEADERS: ReadonlySet<string> = new Set(["authorization", "cookie", "x-api-key"]);
const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

export class RemoteFetchError extends Error {
  constructor(
    readonly code: "unsafe_url" | "too_large" | "too_many_redirects" | "unreachable",
    message: string,
  ) {
    super(message);
    this.name = "RemoteFetchError";
  }
}

export type LookupFn = (hostname: string) => Promise<string[]>;

const defaultLookup: LookupFn = async (hostname) =>
  (await lookup(hostname, { all: true })).map((entry) => entry.address);

function isPrivateV4(ip: string): boolean {
  const [a, b, c] = ip.split(".").map(Number);
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // carrier-grade NAT
  if (a === 169 && b === 254) return true; // link-local, includes cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 0 && c === 0) return true;
  if (a === 192 && b === 168) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  return a >= 224; // multicast and reserved
}

function isPrivateV6(ip: string): boolean {
  const lower = ip.toLowerCase();
  if (lower === "::" || lower === "::1") return true;
  const embeddedDotted = /^::(?:ffff(?::0)?:)?(\d+\.\d+\.\d+\.\d+)$/.exec(lower);
  if (embeddedDotted) return isPrivateV4(embeddedDotted[1]);
  const embeddedHex = /^::(?:ffff(?::0)?:)?([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(lower);
  if (embeddedHex) {
    const hi = parseInt(embeddedHex[1], 16);
    const lo = parseInt(embeddedHex[2], 16);
    return isPrivateV4(`${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`);
  }
  const nat64 = /^64:ff9b(?::1)?::(?:(\d+\.\d+\.\d+\.\d+)|([0-9a-f]{1,4}):([0-9a-f]{1,4}))$/.exec(lower);
  if (nat64) {
    if (nat64[1]) return isPrivateV4(nat64[1]);
    const hi = parseInt(nat64[2], 16);
    const lo = parseInt(nat64[3], 16);
    return isPrivateV4(`${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`);
  }
  const first = parseInt(lower.split(":")[0] || "0", 16);
  if ((first & 0xfe00) === 0xfc00) return true; // unique local fc00::/7
  if ((first & 0xffc0) === 0xfe80) return true; // link-local fe80::/10
  if ((first & 0xffc0) === 0xfec0) return true; // deprecated site-local fec0::/10
  return (first & 0xff00) === 0xff00; // multicast
}

/** True for loopback, private, link-local, multicast and unparseable addresses. */
export function isPrivateAddress(ip: string): boolean {
  if (net.isIPv4(ip)) return isPrivateV4(ip);
  if (net.isIPv6(ip)) return isPrivateV6(ip);
  return true;
}

/**
 * Parses what an owner typed ("mystore.com", "https://shop.example.com/")
 * into a URL. Adds https:// when no scheme is given and rejects anything
 * that is not plain http(s) or that embeds credentials.
 */
export function parseStoreUrl(raw: string): URL {
  const trimmed = raw.trim();
  if (!trimmed) throw new RemoteFetchError("unsafe_url", "Enter your store website address");
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    throw new RemoteFetchError("unsafe_url", "That doesn't look like a valid website address");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new RemoteFetchError("unsafe_url", "Only http(s) store addresses are supported");
  }
  if (url.username || url.password) {
    throw new RemoteFetchError("unsafe_url", "Don't put a username or password in the address");
  }
  return url;
}

export async function assertSafeUrl(url: URL, lookupFn: LookupFn, allowPrivateHosts: boolean): Promise<void> {
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new RemoteFetchError("unsafe_url", "Only http(s) store addresses are supported");
  }
  if (url.username || url.password) {
    throw new RemoteFetchError("unsafe_url", "Don't put a username or password in the address");
  }
  if (allowPrivateHosts) return;
  const host = url.hostname.replace(/^\[|\]$/g, "");
  let addresses: string[];
  if (net.isIP(host)) {
    addresses = [host];
  } else {
    try {
      addresses = await lookupFn(host);
    } catch {
      throw new RemoteFetchError("unreachable", `Could not find "${host}". Check the address for typos.`);
    }
  }
  if (addresses.length === 0 || addresses.some(isPrivateAddress)) {
    throw new RemoteFetchError(
      "unsafe_url",
      "That address points at a private or local network, which isn't allowed here",
    );
  }
}

async function readLimitedBytes(res: Response, maxBytes: number): Promise<Buffer> {
  const declared = Number(res.headers.get("content-length") ?? 0);
  if (declared > maxBytes) {
    await res.body?.cancel().catch(() => undefined);
    throw new RemoteFetchError("too_large", "The remote response is too large");
  }
  if (!res.body) return Buffer.alloc(0);
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => undefined);
        throw new RemoteFetchError("too_large", "The remote response is too large");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks);
}

export type SafeFetchLike = (
  url: string,
  init?: { method?: string; headers?: Record<string, string>; body?: string | FormData },
) => Promise<{
  ok: boolean;
  status: number;
  headers: Headers;
  text(): Promise<string>;
  json(): Promise<unknown>;
  arrayBuffer(): Promise<ArrayBuffer>;
}>;

export interface SafeFetchOptions {
  /** Skip the private-network check (local development only). */
  allowPrivateHosts?: boolean;
  timeoutMs?: number;
  maxBytes?: number;
  maxRedirects?: number;
  /** Pause before the single retry of a failed GET. */
  retryDelayMs?: number;
  /** Test seams. */
  lookupFn?: LookupFn;
  fetchImpl?: typeof fetch;
}

export function createSafeFetch(options: SafeFetchOptions = {}): SafeFetchLike {
  const {
    allowPrivateHosts = false,
    timeoutMs = 10_000,
    maxBytes = 5 * 1024 * 1024,
    maxRedirects = 3,
    retryDelayMs = 500,
    lookupFn = defaultLookup,
    fetchImpl = fetch,
  } = options;

  return async (rawUrl, init = {}) => {
    let current = new URL(rawUrl);
    const origin = current.origin;
    for (let hop = 0; ; hop += 1) {
      await assertSafeUrl(current, lookupFn, allowPrivateHosts);
      // Credentials never follow a redirect to a different origin.
      const headers = { ...(init.headers ?? {}) };
      if (current.origin !== origin) {
        for (const name of Object.keys(headers)) {
          if (SENSITIVE_REDIRECT_HEADERS.has(name.toLowerCase())) delete headers[name];
        }
      }
      // Stores behind a CDN often reset or throttle the first request of a
      // burst, so a GET gets one retry on a network error or 429/502/503/504.
      const canRetry = (init.method ?? "GET").toUpperCase() === "GET";
      let res: Response | undefined;
      for (let attempt = 0; attempt < (canRetry ? 2 : 1); attempt += 1) {
        try {
          res = await fetchImpl(current.toString(), {
            method: init.method,
            headers,
            body: init.body,
            redirect: "manual",
            signal: AbortSignal.timeout(timeoutMs),
          });
        } catch (err) {
          const cause = (err as { cause?: { code?: string } }).cause?.code ?? (err as Error).name;
          log.warn("store request failed", { host: current.hostname, attempt: attempt + 1, cause });
          if (attempt === 0 && canRetry) {
            await sleep(retryDelayMs);
            continue;
          }
          throw new RemoteFetchError("unreachable", `Could not reach ${current.hostname} (${cause})`);
        }
        if (attempt === 0 && canRetry && RETRYABLE_STATUS.has(res.status)) {
          await res.body?.cancel().catch(() => undefined);
          await sleep(retryDelayMs);
          continue;
        }
        break;
      }
      if (!res) throw new RemoteFetchError("unreachable", `Could not reach ${current.hostname}`);
      const location = res.status >= 300 && res.status < 400 ? res.headers.get("location") : null;
      if (location) {
        await res.body?.cancel().catch(() => undefined);
        if (hop >= maxRedirects) {
          throw new RemoteFetchError("too_many_redirects", "The store address redirects too many times");
        }
        try {
          current = new URL(location, current);
        } catch {
          throw new RemoteFetchError("unsafe_url", "The store returned an invalid redirect address");
        }
        const method = (init.method ?? "GET").toUpperCase();
        if (current.origin !== origin && method !== "GET" && method !== "HEAD") {
          throw new RemoteFetchError("unsafe_url", "Cross-origin redirects are not allowed for write requests");
        }
        continue;
      }
      let bytes: Buffer;
      try {
        bytes = await readLimitedBytes(res, maxBytes);
      } catch (err) {
        if (err instanceof RemoteFetchError) throw err;
        throw new RemoteFetchError("unreachable", `Could not read the response from ${current.hostname}`);
      }
      return {
        ok: res.ok,
        status: res.status,
        headers: res.headers,
        text: async () => bytes.toString("utf8"),
        json: async () => JSON.parse(bytes.toString("utf8")) as unknown,
        arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer,
      };
    }
  };
}
