import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import Toutye, { SignatureError, verifyWebhook, webhooks } from "../src/index";

const secret = "whsec_test_secret";
const body = JSON.stringify({ id: "evt_1", type: "message.delivered", created: "2026-12-09T10:00:00.000Z", data: { messageId: "msg_1", conversationId: null, to: "+1", campaignId: null, at: "2026-12-09T10:00:00.000Z" } });
const now = () => Math.floor(Date.now() / 1000);
// Written out by hand from the documented rule, not with the library's own sign().
const hmac = (s: string, ts: number, b: string) => createHmac("sha256", s).update(`${ts}.${b}`).digest("hex");

describe("webhooks.verify", () => {
  it("accepts a good signature and returns the event", () => {
    const ts = now();
    const event = Toutye.webhooks.verify(body, { "Toutye-Timestamp": String(ts), "Toutye-Signature": `v1=${hmac(secret, ts, body)}` }, secret);
    expect(event.type).toBe("message.delivered");
    expect(event.id).toBe("evt_1");
  });

  it("works on raw bytes and on fetch Headers", () => {
    const ts = now();
    const h = new Headers({ "toutye-timestamp": String(ts), "toutye-signature": `v1=${hmac(secret, ts, body)}` });
    expect(webhooks.verify(new TextEncoder().encode(body), h, secret).id).toBe("evt_1");
    expect(verifyWebhook(Buffer.from(body), h, secret).id).toBe("evt_1");
  });

  it("refuses a bad signature", () => {
    const ts = now();
    expect(() => webhooks.verify(body, { "toutye-timestamp": String(ts), "toutye-signature": `v1=${hmac("whsec_other", ts, body)}` }, secret)).toThrow(SignatureError);
    expect(() => webhooks.verify(body + " ", { "toutye-timestamp": String(ts), "toutye-signature": `v1=${hmac(secret, ts, body)}` }, secret)).toThrow(SignatureError);
    expect(() => webhooks.verify(body, { "toutye-timestamp": String(ts), "toutye-signature": `v0=${hmac(secret, ts, body)}` }, secret)).toThrow(SignatureError);
    expect(() => webhooks.verify(body, { "toutye-timestamp": String(ts) }, secret)).toThrow(SignatureError);
  });

  it("refuses an old timestamp, and one from the future", () => {
    const old = now() - 301;
    expect(() => webhooks.verify(body, { "toutye-timestamp": String(old), "toutye-signature": `v1=${hmac(secret, old, body)}` }, secret)).toThrow(/too far/);
    const later = now() + 400;
    expect(() => webhooks.verify(body, { "toutye-timestamp": String(later), "toutye-signature": `v1=${hmac(secret, later, body)}` }, secret)).toThrow(SignatureError);
    const ts = now() - 1000;
    expect(webhooks.verify(body, { "toutye-timestamp": String(ts), "toutye-signature": `v1=${hmac(secret, ts, body)}` }, secret, 1200).id).toBe("evt_1");
  });

  it("accepts either signature during a secret rotation", () => {
    const ts = now();
    const header = `v1=${hmac("whsec_new", ts, body)},v1=${hmac("whsec_old", ts, body)}`;
    expect(webhooks.verify(body, { "toutye-timestamp": String(ts), "toutye-signature": header }, "whsec_old").id).toBe("evt_1");
    expect(webhooks.verify(body, { "toutye-timestamp": String(ts), "toutye-signature": header }, "whsec_new").id).toBe("evt_1");
    expect(() => webhooks.verify(body, { "toutye-timestamp": String(ts), "toutye-signature": header }, "whsec_third")).toThrow(SignatureError);
  });

  it("returns a typed webhook.test event", () => {
    const ts = now();
    const raw = JSON.stringify({ id: "evt_t", type: "webhook.test", created: "2026-12-09T10:00:00.000Z", data: { message: "This is a test from Toutye." } });
    const event = webhooks.verify(raw, { "toutye-timestamp": String(ts), "toutye-signature": `v1=${hmac(secret, ts, raw)}` }, secret);
    expect(event.type === "webhook.test" ? event.data.message : null).toBe("This is a test from Toutye.");
  });

  it("signs the way Toutye documents", () => {
    expect(webhooks.sign(body, secret, 1765274400)).toBe(hmac(secret, 1765274400, body));
  });
});
