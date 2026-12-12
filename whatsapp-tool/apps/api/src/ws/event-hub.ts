// In-process event hub: the single fan-out point for dashboard events.
// Services (inbox, orders) broadcast here; the WebSocket server subscribes
// and forwards to connected browsers. Decoupled so the app factory can wire
// producers before the HTTP server (and its WebSocket upgrade) exists.

import type { WsEvent } from "@wat/shared";

type Listener = (event: WsEvent) => void;

export class EventHub {
  private readonly listeners = new Set<Listener>();

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  broadcast(event: WsEvent): void {
    for (const listener of this.listeners) {
      try {
        listener(event);
      } catch (err) {
        console.error("[events] listener failed", err);
      }
    }
  }
}
