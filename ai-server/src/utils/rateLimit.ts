/**
 * Request limits (security review, December 2026), kept in memory: no extra
 * package, nothing on disk. Each key (a teacher's uid, or a visitor's network
 * address) may make `limit` requests per `windowMs`; past that the request is
 * refused with 429 "Too many requests" until the window moves on.
 *
 * The real visitor address: every request reaches this server through the
 * Cloudflare tunnel, which connects from this computer itself (127.0.0.1), so
 * Express sees the same address for everyone. Cloudflare adds the visitor's
 * own address in the CF-Connecting-IP header; `clientAddress` uses it, but
 * only when the request really came through the tunnel (from this computer),
 * so nobody on the network can pretend to be someone else.
 */
import type { Request, RequestHandler } from "express";
import { AppError } from "./errors.js";

const LOOPBACK = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);

export function clientAddress(req: Request): string {
  const socket = req.socket?.remoteAddress ?? "";
  if (LOOPBACK.has(socket)) {
    const cf = req.headers["cf-connecting-ip"];
    const value = Array.isArray(cf) ? cf[0] : cf;
    if (value && /^[0-9a-fA-F:.]{3,45}$/.test(value.trim())) return value.trim();
  }
  return socket || "unknown";
}

export class RateLimiter {
  private hits = new Map<string, number[]>();

  constructor(private limit: number, private windowMs: number) {
    // Forget idle keys now and then, so the map cannot grow without end.
    setInterval(() => this.sweep(), Math.max(windowMs, 60_000)).unref();
  }

  /** Counts one request for `key`; false when the key is over its limit. */
  take(key: string): boolean {
    const now = Date.now();
    const recent = (this.hits.get(key) ?? []).filter((t) => now - t < this.windowMs);
    if (recent.length >= this.limit) {
      this.hits.set(key, recent);
      return false;
    }
    recent.push(now);
    this.hits.set(key, recent);
    return true;
  }

  private sweep() {
    const now = Date.now();
    for (const [key, times] of this.hits) if (times.every((t) => now - t >= this.windowMs)) this.hits.delete(key);
  }
}

/** Express middleware: at most `limit` requests per `windowMs` from one network address. */
export function limitByAddress(limit: number, windowMs: number, message = "Too many requests. Wait a minute and try again."): RequestHandler {
  const limiter = new RateLimiter(limit, windowMs);
  return (req, _res, next) => {
    if (!limiter.take(clientAddress(req))) return next(new AppError(429, message, "rate_limited"));
    next();
  };
}
