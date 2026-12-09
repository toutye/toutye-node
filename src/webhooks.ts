import { createHmac, timingSafeEqual } from "node:crypto";
import { SignatureError } from "./errors";
import type { WebhookEvent } from "./types";

export type WebhookHeaders = { get(name: string): string | null } | Record<string, string | string[] | undefined>;

function header(headers: WebhookHeaders, name: string): string | undefined {
  if (typeof (headers as { get?: unknown }).get === "function") {
    return (headers as { get(name: string): string | null }).get(name) ?? undefined;
  }
  const lower = name.toLowerCase();
  for (const [k, v] of Object.entries(headers as Record<string, string | string[] | undefined>)) {
    if (k.toLowerCase() === lower) return Array.isArray(v) ? v.join(",") : v;
  }
  return undefined;
}

/** The hex signature Toutye puts after `v1=`: HMAC-SHA256(secret, "<timestamp>.<body>"). */
export function sign(payload: string | Uint8Array, secret: string, timestamp: number): string {
  const body = typeof payload === "string" ? Buffer.from(payload, "utf8") : Buffer.from(payload);
  return createHmac("sha256", secret).update(`${timestamp}.`).update(body).digest("hex");
}

/**
 * Check a webhook delivery and return its event. `payload` is the raw body exactly as received.
 * Throws SignatureError when no `v1=` signature matches, or the timestamp is more than
 * `tolerance` seconds from now.
 */
export function verify(payload: string | Uint8Array, headers: WebhookHeaders, secret: string, tolerance = 300): WebhookEvent {
  const tsHeader = header(headers, "toutye-timestamp");
  const sigHeader = header(headers, "toutye-signature");
  if (!tsHeader || !sigHeader) throw new SignatureError("The Toutye-Timestamp or Toutye-Signature header is missing.");
  if (!/^\d+$/.test(tsHeader.trim())) throw new SignatureError("The Toutye-Timestamp header is not a Unix time.");
  const timestamp = Number(tsHeader.trim());
  if (Math.abs(Math.floor(Date.now() / 1000) - timestamp) > tolerance) {
    throw new SignatureError("The timestamp is too far from now: refuse it (a replay, or a wrong clock).");
  }
  const expected = Buffer.from(sign(payload, secret, timestamp), "utf8");
  const ok = sigHeader
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part.startsWith("v1="))
    .some((part) => {
      const given = Buffer.from(part.slice(3), "utf8");
      return given.length === expected.length && timingSafeEqual(given, expected);
    });
  if (!ok) throw new SignatureError("No signature matches: check the signing secret, and pass the raw body.");
  const text = typeof payload === "string" ? payload : Buffer.from(payload).toString("utf8");
  try {
    return JSON.parse(text) as WebhookEvent;
  } catch {
    throw new SignatureError("The body is not JSON.");
  }
}

export const webhooks = { verify, sign };
