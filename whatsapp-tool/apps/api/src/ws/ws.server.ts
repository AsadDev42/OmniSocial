// WebSocket server: pushes live events (new message, conversation change,
// owner alert) to the dashboard so the inbox updates without refresh.
// When constructed with an EventHub it forwards every hub event to the
// connected browsers; broadcast() remains for direct producers.
//
// Security hardening:
// - Fail-closed: if `options.verifyToken` is omitted, every connection is
//   rejected with 4401 (never fails open).
// - Origin enforcement: when an `Origin` header is present (browsers always
//   send one), it must match the request Host, be a loopback origin talking to
//   a loopback Host, or appear in `allowedOrigins` (STATUS_CORS_ORIGINS).
//   Disallowed origins are closed with 4403.
// - No query-string tokens: tokens are accepted ONLY via the `Authorization:
//   Bearer <token>` header or `Sec-WebSocket-Protocol` (`wat.auth.<token>` /
//   `bearer.<token>`), never `?token=`, so JWTs never leak into access or
//   proxy logs. When the client offers `wat.v1` alongside `wat.auth.<token>`,
//   the server selects `wat.v1` so the token is never echoed in response headers.

import type { IncomingMessage, Server as HttpServer } from "node:http";
import { WebSocketServer, WebSocket } from "ws";
import type { WsEvent } from "@wat/shared";
import { parseStatusOrigins } from "../lib/status-cors";
import type { EventHub } from "./event-hub";

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);

function extractHostname(hostHeader: string | undefined): string {
  if (!hostHeader) return "";
  try {
    return new URL(`http://${hostHeader}`).hostname.toLowerCase();
  } catch {
    return "";
  }
}

export function isWsOriginAllowed(
  originHeader: string | undefined,
  hostHeader: string | undefined,
  allowedOrigins: readonly string[],
): boolean {
  if (!originHeader) return true;
  let parsed: URL;
  try {
    parsed = new URL(originHeader);
  } catch {
    return false;
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return false;
  if (hostHeader && parsed.host.toLowerCase() === hostHeader.toLowerCase()) return true;
  const originHost = parsed.hostname.toLowerCase();
  const requestHost = extractHostname(hostHeader);
  if (LOOPBACK_HOSTS.has(originHost) && LOOPBACK_HOSTS.has(requestHost)) return true;
  return allowedOrigins.includes(parsed.origin);
}

function extractTokenFromRequest(request: IncomingMessage): string {
  const authHeader = request.headers.authorization;
  if (typeof authHeader === "string") {
    const match = /^Bearer\s+(\S+)$/i.exec(authHeader.trim());
    if (match) return match[1];
  }

  const rawProto = request.headers["sec-websocket-protocol"];
  const protoHeader = Array.isArray(rawProto) ? rawProto.join(",") : (rawProto ?? "");
  if (protoHeader) {
    for (const part of protoHeader.split(",")) {
      const item = part.trim();
      if (item.startsWith("wat.auth.") && item.length > "wat.auth.".length) {
        return item.slice("wat.auth.".length);
      }
      if (item.startsWith("bearer.") && item.length > "bearer.".length) {
        return item.slice("bearer.".length);
      }
    }
  }

  return "";
}

export interface WsHubOptions {
  /** Returns true when the presented token belongs to the owner. Fail-closed if omitted. */
  verifyToken?: (token: string) => boolean;
  /** Additional allowed browser origins (defaults to STATUS_CORS_ORIGINS). */
  allowedOrigins?: string[];
}

export class WsHub {
  private readonly wss: WebSocketServer;
  private readonly clients = new Set<WebSocket>();
  private readonly unsubscribe?: () => void;

  constructor(server: HttpServer, hub?: EventHub, options: WsHubOptions = {}) {
    const allowedOrigins = options.allowedOrigins ?? parseStatusOrigins(process.env.STATUS_CORS_ORIGINS);
    this.wss = new WebSocketServer({
      server,
      path: "/ws",
      handleProtocols: (protocols) => {
        if (protocols.has("wat.v1")) return "wat.v1";
        for (const proto of protocols) {
          if (!proto.startsWith("wat.auth.") && !proto.startsWith("bearer.")) return proto;
        }
        // Never echo bearer/auth subprotocol tokens back in the HTTP 101 header.
        return false;
      },
    });
    this.wss.on("connection", (socket, request) => {
      const origin = typeof request.headers.origin === "string" ? request.headers.origin : undefined;
      if (!isWsOriginAllowed(origin, request.headers.host, allowedOrigins)) {
        socket.close(4403, "forbidden origin");
        return;
      }
      if (!options.verifyToken) {
        socket.close(4401, "unauthorized");
        return;
      }
      const token = extractTokenFromRequest(request);
      if (!token || !options.verifyToken(token)) {
        socket.close(4401, "unauthorized");
        return;
      }
      this.clients.add(socket);
      socket.on("close", () => this.clients.delete(socket));
      socket.on("error", () => this.clients.delete(socket));
    });
    if (hub) {
      this.unsubscribe = hub.subscribe((event) => this.deliver(event));
    }
  }

  broadcast(event: WsEvent): void {
    this.deliver(event);
  }

  private deliver(event: WsEvent): void {
    const data = JSON.stringify(event);
    for (const client of this.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(data);
      }
    }
  }

  get clientCount(): number {
    return this.clients.size;
  }

  close(): void {
    this.unsubscribe?.();
    for (const client of this.clients) {
      client.close();
      client.terminate();
    }
    this.clients.clear();
    this.wss.close();
  }
}
