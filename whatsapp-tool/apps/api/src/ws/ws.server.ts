// WebSocket server: pushes live events (new message, conversation change,
// owner alert) to the dashboard so the inbox updates without refresh.
// When constructed with an EventHub it forwards every hub event to the
// connected browsers; broadcast() remains for direct producers.
//
// Authentication (Phase 5 QA): event payloads contain full message bodies,
// so the stream is owner-only like every other route. Browsers cannot set
// an Authorization header on a WebSocket, so the dashboard passes the JWT
// as the `token` query parameter and the production wiring supplies a
// verifier; connections without a valid token are closed with 4401 before
// they are added to the client set. The verifier is optional ONLY so unit
// tests can construct a bare hub; index.ts always passes one.

import type { Server as HttpServer } from "node:http";
import { WebSocketServer, WebSocket } from "ws";
import type { WsEvent } from "@wat/shared";
import type { EventHub } from "./event-hub";

export interface WsHubOptions {
  /** Returns true when the presented token belongs to the owner. */
  verifyToken?: (token: string) => boolean;
}

export class WsHub {
  private readonly wss: WebSocketServer;
  private readonly clients = new Set<WebSocket>();
  private readonly unsubscribe?: () => void;

  constructor(server: HttpServer, hub?: EventHub, options: WsHubOptions = {}) {
    this.wss = new WebSocketServer({ server, path: "/ws" });
    this.wss.on("connection", (socket, request) => {
      if (options.verifyToken) {
        const url = new URL(request.url ?? "/ws", "http://localhost");
        const token = url.searchParams.get("token") ?? "";
        if (!token || !options.verifyToken(token)) {
          socket.close(4401, "unauthorized");
          return;
        }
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
    for (const client of this.clients) client.close();
    this.wss.close();
  }
}
