// The OmniSocial tool reads /health and /ready from another origin. Only those
// two GET routes get CORS, and only for localhost or an origin on the list.

import { describe, expect, it } from "vitest";
import { isStatusOriginAllowed, parseStatusOrigins, statusCors } from "../src/lib/status-cors";

interface FakeRes {
  headers: Record<string, string>;
  statusCode: number;
  ended: boolean;
  setHeader(k: string, v: string): void;
  status(n: number): FakeRes;
  end(): void;
}

function run(method: string, path: string, origin: string | undefined, extra?: string) {
  const res: FakeRes = {
    headers: {},
    statusCode: 200,
    ended: false,
    setHeader(k, v) {
      this.headers[k] = v;
    },
    status(n) {
      this.statusCode = n;
      return this;
    },
    end() {
      this.ended = true;
    },
  };
  let nexted = false;
  statusCors(extra)(
    { method, path, headers: origin ? { origin } : {} } as never,
    res as never,
    () => {
      nexted = true;
    },
  );
  return { res, nexted };
}

describe("status CORS", () => {
  it("allows localhost on any port for /health and /ready", () => {
    for (const p of ["/health", "/ready"]) {
      const { res, nexted } = run("GET", p, "http://localhost:5173");
      expect(res.headers["Access-Control-Allow-Origin"]).toBe("http://localhost:5173");
      expect(nexted).toBe(true);
    }
  });

  it("answers the preflight with 204 and GET only", () => {
    const { res, nexted } = run("OPTIONS", "/health", "http://127.0.0.1:8080");
    expect(res.statusCode).toBe(204);
    expect(res.headers["Access-Control-Allow-Methods"]).toBe("GET");
    expect(nexted).toBe(false);
  });

  it("never opens login, inbox or settings", () => {
    for (const p of ["/auth/login", "/inbox/conversations", "/settings", "/audit"]) {
      const { res, nexted } = run("GET", p, "http://localhost:5173");
      expect(res.headers["Access-Control-Allow-Origin"]).toBeUndefined();
      expect(nexted).toBe(true);
    }
  });

  it("does not open POST on the status routes", () => {
    const { res } = run("POST", "/health", "http://localhost:5173");
    expect(res.headers["Access-Control-Allow-Origin"]).toBeUndefined();
  });

  it("rejects an unknown origin unless it is on the list", () => {
    expect(run("GET", "/ready", "https://evil.example").res.headers["Access-Control-Allow-Origin"]).toBeUndefined();
    const ok = run("GET", "/ready", "https://omni.example.com", "https://omni.example.com/");
    expect(ok.res.headers["Access-Control-Allow-Origin"]).toBe("https://omni.example.com");
  });

  it("parses the list and ignores junk", () => {
    expect(parseStatusOrigins("https://a.example, nonsense ,http://b.example/")).toEqual(["https://a.example", "http://b.example"]);
    expect(isStatusOriginAllowed("http://localhost:4000", [])).toBe(true);
    expect(isStatusOriginAllowed("http://localhost.evil.com", [])).toBe(false);
  });
});
