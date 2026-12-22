import { describe, expect, it } from "vitest";
import Toutye, {
  VERSION,
  AuthenticationError,
  ConflictError,
  ConnectionError,
  NotFoundError,
  PermissionError,
  RateLimitError,
  ServerError,
  ToutyeError,
  ValidationError,
} from "../src/index";

interface Call {
  url: URL;
  method: string;
  headers: Record<string, string>;
  body: unknown;
}

type Answer = Response | Error | ((call: Call) => Response);

/** A fake HTTP layer: answers in order, records each request. */
function fake(...answers: Answer[]) {
  const calls: Call[] = [];
  const waits: number[] = [];
  const fetchFn = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const headers: Record<string, string> = {};
    for (const [k, v] of Object.entries((init?.headers ?? {}) as Record<string, string>)) headers[k.toLowerCase()] = v;
    const raw = init?.body;
    const body = typeof raw === "string" ? JSON.parse(raw) : raw;
    const call = { url: new URL(String(input)), method: init?.method ?? "GET", headers, body };
    calls.push(call);
    const a = answers.shift();
    if (!a) throw new Error("no more answers");
    if (a instanceof Error) throw a;
    return typeof a === "function" ? a(call) : a;
  };
  const client = new Toutye({ apiKey: "tt_test_123", baseUrl: "https://api.example.test/", fetch: fetchFn as typeof fetch, sleep: async (ms) => void waits.push(ms) });
  return { client, calls, waits };
}

const json = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });

const message = (over: Record<string, unknown> = {}) => ({
  id: "msg_1",
  conversationId: null,
  contactId: null,
  from: "num_1",
  to: "+15550001111",
  direction: "out",
  type: "text",
  content: { body: "hi" },
  status: "queued",
  error: null,
  category: null,
  priceMicros: null,
  source: "api",
  clientRef: null,
  scheduledAt: null,
  sentAt: null,
  deliveredAt: null,
  readAt: null,
  failedAt: null,
  erasedAt: null,
  createdAt: "2026-12-09T10:00:00.000Z",
  ...over,
});

describe("client", () => {
  it("takes the key from TOUTYE_API_KEY and refuses to start without one", () => {
    const saved = process.env.TOUTYE_API_KEY;
    try {
      process.env.TOUTYE_API_KEY = "tt_env";
      expect(new Toutye().baseUrl).toBe("https://api.toutye.com");
      delete process.env.TOUTYE_API_KEY;
      expect(() => new Toutye()).toThrow(ToutyeError);
    } finally {
      if (saved === undefined) delete process.env.TOUTYE_API_KEY;
      else process.env.TOUTYE_API_KEY = saved;
    }
  });

  it("builds a send: auth, user agent, JSON body and a generated Idempotency-Key", async () => {
    const { client, calls } = fake(json(202, message()));
    const m = await client.messages.send({ to: "+15550001111", type: "text", text: { body: "hi" } });
    expect(m.id).toBe("msg_1");
    const c = calls[0]!;
    expect(c.method).toBe("POST");
    expect(c.url.toString()).toBe("https://api.example.test/v1/messages");
    expect(c.headers.authorization).toBe("Bearer tt_test_123");
    expect(c.headers["user-agent"]).toBe(`toutye-node/${VERSION}`);
    expect(c.headers["content-type"]).toBe("application/json");
    expect(c.headers["idempotency-key"]).toMatch(/^[0-9a-f-]{36}$/);
    expect(c.body).toEqual({ to: "+15550001111", type: "text", text: { body: "hi" }, idempotencyKey: c.headers["idempotency-key"] });
  });

  it("keeps the caller's idempotency key", async () => {
    const { client, calls } = fake(json(202, message()), json(202, message()));
    await client.messages.send({ to: "+1", type: "text", text: { body: "a" } }, { idempotencyKey: "order-42" });
    await client.messages.send({ to: "+1", type: "text", text: { body: "a" }, idempotencyKey: "order-43" });
    expect(calls[0]!.headers["idempotency-key"]).toBe("order-42");
    expect(calls[1]!.headers["idempotency-key"]).toBe("order-43");
    expect((calls[1]!.body as { idempotencyKey: string }).idempotencyKey).toBe("order-43");
  });

  it("covers a batch with one key, so the same batch sent again sends once", async () => {
    const answer = () => json(200, { accepted: 2, refused: 0, results: [] });
    const { client, calls } = fake(answer(), answer());
    await client.messages.sendBatch({ messages: [{ to: "+1", type: "text", text: { body: "a" } }, { to: "+2", type: "text", text: { body: "b" }, idempotencyKey: "mine" }] });
    await client.messages.sendBatch({ messages: [{ to: "+1", type: "text", text: { body: "a" } }] }, { idempotencyKey: "monday" });
    expect(calls[0]!.headers["idempotency-key"]).toMatch(/^[0-9a-f-]{36}$/);
    expect(calls[0]!.body).toEqual({ messages: [{ to: "+1", type: "text", text: { body: "a" } }, { to: "+2", type: "text", text: { body: "b" }, idempotencyKey: "mine" }] });
    expect(calls[1]!.headers["idempotency-key"]).toBe("monday");
    expect(calls[1]!.body).toEqual({ messages: [{ to: "+1", type: "text", text: { body: "a" } }] });
  });

  it("builds queries, paths and dates", async () => {
    const { client, calls } = fake(json(200, { data: [] }), json(200, { currency: "USD" }), json(200, message()));
    await client.messages.list({ limit: 5, before: new Date("2026-12-01T00:00:00Z"), conversationId: "cnv_1", status: undefined });
    await client.pricing.quote({ to: "+15550001111", category: "service", inServiceWindow: true });
    await client.messages.get("msg/1");
    expect(calls[0]!.url.search).toBe("?limit=5&before=2026-12-01T00%3A00%3A00.000Z&conversationId=cnv_1");
    expect(Object.fromEntries(calls[1]!.url.searchParams)).toEqual({ to: "+15550001111", category: "service", inServiceWindow: "true" });
    expect(calls[2]!.url.pathname).toBe("/v1/messages/msg%2F1");
  });

  it("uses each operation's method and path", async () => {
    const ok = () => json(200, {});
    const { client, calls } = fake(...Array.from({ length: 35 }, ok));
    await client.messages.cancel("m");
    await client.messages.erase("m");
    await client.contacts.create({ phone: "+1" });
    await client.contacts.list({ tag: "vip", erased: true });
    await client.contacts.get("c");
    await client.contacts.update("c", { name: "Awa", fields: { shoe: null } });
    await client.contacts.delete("c");
    await client.contacts.setConsent("c", { consent: "granted" });
    await client.conversations.list({ status: "open" });
    await client.conversations.get("v", { limit: 3 });
    await client.conversations.close("v");
    await client.conversations.handover("v", { reason: "asks for a person" });
    await client.templates.create({ numberId: "n", name: "hello", language: "en", category: "utility", components: [] });
    await client.templates.list({ status: "approved" });
    await client.templates.get("t");
    await client.templates.delete("t");
    await client.campaigns.create({ name: "x", numberId: "n", templateId: "t", audience: { contactIds: ["c"] } });
    await client.campaigns.list();
    await client.campaigns.get("k");
    await client.campaigns.launch("k");
    await client.campaigns.pause("k");
    await client.campaigns.cancel("k");
    await client.files.upload({ file: new Uint8Array([1, 2, 3]), name: "menu.pdf" });
    await client.account.get();
    await client.account.balance();
    await client.numbers.list();
    await client.wallet.get();
    await client.webhookEndpoints.create({ url: "https://example.test/hook", events: ["*"] });
    await client.webhookEndpoints.list();
    await client.webhookEndpoints.verify("w");
    await client.webhookEndpoints.delete("w");
    await client.events.list({ type: "message.delivered" });
    await client.messages.sendBatch({ messages: [] });
    await client.messages.list();
    await client.pricing.quote({ to: "+1", category: "marketing" });
    expect(calls.map((c) => `${c.method} ${c.url.pathname}${c.url.search}`)).toEqual([
      "POST /v1/messages/m/cancel",
      "DELETE /v1/messages/m",
      "POST /v1/contacts",
      "GET /v1/contacts?tag=vip&erased=true",
      "GET /v1/contacts/c",
      "PATCH /v1/contacts/c",
      "DELETE /v1/contacts/c",
      "POST /v1/contacts/c/consent",
      "GET /v1/conversations?status=open",
      "GET /v1/conversations/v?limit=3",
      "POST /v1/conversations/v/close",
      "POST /v1/conversations/v/handover",
      "POST /v1/templates",
      "GET /v1/templates?status=approved",
      "GET /v1/templates/t",
      "DELETE /v1/templates/t",
      "POST /v1/campaigns",
      "GET /v1/campaigns",
      "GET /v1/campaigns/k",
      "POST /v1/campaigns/k/launch",
      "POST /v1/campaigns/k/pause",
      "POST /v1/campaigns/k/cancel",
      "POST /v1/files?name=menu.pdf",
      "GET /v1/account",
      "GET /v1/account/balance",
      "GET /v1/numbers",
      "GET /v1/wallet",
      "POST /v1/webhook-endpoints",
      "GET /v1/webhook-endpoints",
      "POST /v1/webhook-endpoints/w/verify",
      "DELETE /v1/webhook-endpoints/w",
      "GET /v1/events?type=message.delivered",
      "POST /v1/messages/batch",
      "GET /v1/messages",
      "GET /v1/pricing/quote?to=%2B1&category=marketing",
    ]);
    expect(calls[5]!.body).toEqual({ name: "Awa", fields: { shoe: null } });
    expect(calls[11]!.body).toEqual({ reason: "asks for a person" });
  });

  it("uploads raw bytes with the file's type", async () => {
    const { client, calls } = fake(json(201, { id: "fil_1" }), json(201, { id: "fil_2" }), json(201, { id: "fil_3" }));
    await client.files.upload({ file: new Uint8Array([1, 2, 3]), name: "photo.JPG" });
    await client.files.upload({ file: new Blob(["x"], { type: "audio/ogg" }), name: "note" });
    await client.files.upload({ file: new Uint8Array([0]), name: "data.bin", contentType: "application/pdf" });
    expect(calls[0]!.headers["content-type"]).toBe("image/jpeg");
    expect(calls[0]!.body).toBeInstanceOf(Uint8Array);
    expect(calls[1]!.headers["content-type"]).toBe("audio/ogg");
    expect(calls[2]!.headers["content-type"]).toBe("application/pdf");
    expect(calls[2]!.url.searchParams.get("name")).toBe("data.bin");
  });
});

describe("errors", () => {
  const cases: Array<[number, new (...a: never[]) => ToutyeError]> = [
    [400, ValidationError],
    [422, ValidationError],
    [401, AuthenticationError],
    [403, PermissionError],
    [404, NotFoundError],
    [409, ConflictError],
    [402, ToutyeError],
  ];
  for (const [status, type] of cases) {
    it(`maps ${status} to ${type.name}`, async () => {
      const { client } = fake(json(status, { error: { code: "some_code", message: "Plain words.", field: "to" } }, { "x-request-id": "req_9" }));
      const e = await client.contacts.create({ phone: "+1" }).catch((x: unknown) => x);
      expect(e).toBeInstanceOf(type);
      expect(e).toBeInstanceOf(ToutyeError);
      expect(e).toMatchObject({ status, code: "some_code", message: "Plain words.", field: "to", requestId: "req_9" });
    });
  }

  it("maps 429 with Retry-After and 5xx", async () => {
    const { client } = fake(json(429, { error: { code: "rate_limited", message: "Too many." } }, { "retry-after": "7" }), json(503, { error: { code: "sending_stopped", message: "Paused." } }));
    const e = await client.contacts.create({ phone: "+1" }).catch((x: unknown) => x);
    expect(e).toBeInstanceOf(RateLimitError);
    expect((e as RateLimitError).retryAfter).toBe(7);
    const s = await client.contacts.create({ phone: "+1" }).catch((x: unknown) => x);
    expect(s).toBeInstanceOf(ServerError);
    expect((s as ServerError).message).toBe("Paused.");
  });

  it("handles a body that is not JSON", async () => {
    const { client } = fake(new Response("Bad Gateway", { status: 502 }));
    const e = await client.contacts.create({ phone: "+1" }).catch((x: unknown) => x);
    expect(e).toBeInstanceOf(ServerError);
    expect((e as ServerError).message).toBe("Bad Gateway");
    expect((e as ServerError).code).toBeNull();
  });

  it("turns a network failure into ConnectionError", async () => {
    const { client } = fake(new TypeError("fetch failed"));
    const e = await client.contacts.create({ phone: "+1" }).catch((x: unknown) => x);
    expect(e).toBeInstanceOf(ConnectionError);
    expect((e as ConnectionError).status).toBeNull();
  });
});

describe("retries", () => {
  const err = (status: number, headers: Record<string, string> = {}) => json(status, { error: { code: "x", message: "x" } }, headers);

  it("retries a GET on 5xx and connection errors, up to maxRetries", async () => {
    const { client, calls, waits } = fake(err(500), new TypeError("fetch failed"), json(200, { data: [] }));
    await client.numbers.list();
    expect(calls).toHaveLength(3);
    expect(waits).toHaveLength(2);
    expect(waits[0]!).toBeGreaterThan(370);
    expect(waits[0]!).toBeLessThanOrEqual(500);
    expect(waits[1]!).toBeGreaterThan(740);
    expect(waits[1]!).toBeLessThanOrEqual(1000);
  });

  it("honours Retry-After on 429", async () => {
    const { client, waits } = fake(err(429, { "retry-after": "3" }), json(200, {}));
    await client.account.get();
    expect(waits).toEqual([3000]);
  });

  it("gives up after maxRetries with the last error", async () => {
    const { client, calls } = fake(err(502), err(503), err(504));
    await expect(client.account.get()).rejects.toBeInstanceOf(ServerError);
    expect(calls).toHaveLength(3);
  });

  it("follows a per-call maxRetries", async () => {
    const { client, calls } = fake(err(500));
    await expect(client.account.get({ maxRetries: 0 })).rejects.toBeInstanceOf(ServerError);
    expect(calls).toHaveLength(1);
  });

  it("retries a send with the same Idempotency-Key", async () => {
    const { client, calls } = fake(err(503), new TypeError("fetch failed"), json(202, message()));
    await client.messages.send({ to: "+1", type: "text", text: { body: "once" } });
    expect(calls).toHaveLength(3);
    const keys = calls.map((c) => c.headers["idempotency-key"]);
    expect(new Set(keys).size).toBe(1);
    expect(calls.map((c) => (c.body as { idempotencyKey: string }).idempotencyKey)).toEqual(keys);
  });

  it("does not retry a POST without an idempotency key", async () => {
    const { client, calls } = fake(err(500));
    await expect(client.contacts.create({ phone: "+1" })).rejects.toBeInstanceOf(ServerError);
    const c2 = fake(new TypeError("fetch failed"));
    await expect(c2.client.campaigns.launch("k")).rejects.toBeInstanceOf(ConnectionError);
    expect(calls).toHaveLength(1);
    expect(c2.calls).toHaveLength(1);
  });

  it("does not retry a 4xx other than 429", async () => {
    const { client, calls } = fake(err(404));
    await expect(client.messages.get("nope")).rejects.toBeInstanceOf(NotFoundError);
    expect(calls).toHaveLength(1);
  });
});

describe("paging", () => {
  it("follows hasMore with before = createdAt and beforeId = id of the last item", async () => {
    const page1 = { data: [message({ id: "a", createdAt: "2026-12-09T10:00:03.000Z" }), message({ id: "b", createdAt: "2026-12-09T10:00:02.000Z" })], hasMore: true };
    const page2 = { data: [message({ id: "c", createdAt: "2026-12-09T10:00:01.000Z" })], hasMore: false };
    const { client, calls } = fake(json(200, page1), json(200, page2));
    const ids: string[] = [];
    for await (const m of client.messages.listAutoPaging({ direction: "out" })) ids.push(m.id);
    expect(ids).toEqual(["a", "b", "c"]);
    expect(calls.map((c) => [c.url.searchParams.get("before"), c.url.searchParams.get("beforeId")])).toEqual([[null, null], ["2026-12-09T10:00:02.000Z", "b"]]);
    expect(calls.every((c) => c.url.searchParams.get("direction") === "out")).toBe(true);
  });

  it("keeps going after a short page while hasMore is true", async () => {
    const { client, calls } = fake(
      json(200, { data: [message({ id: "a" })], hasMore: true }),
      json(200, { data: [message({ id: "b", createdAt: "2026-12-09T09:00:00.000Z" })], hasMore: false }),
    );
    const ids: string[] = [];
    for await (const m of client.messages.listAutoPaging({ limit: 5 })) ids.push(m.id);
    expect(ids).toEqual(["a", "b"]);
    expect(calls).toHaveLength(2);
    expect(calls[1]!.url.searchParams.get("limit")).toBe("5");
    expect(calls[1]!.url.searchParams.get("beforeId")).toBe("a");
  });

  it("stops on hasMore false even when the limit is above the server's maximum", async () => {
    const { client, calls } = fake(json(200, { data: [message({ id: "a" }), message({ id: "b", createdAt: "2026-12-09T09:00:00.000Z" })], hasMore: false }));
    const ids: string[] = [];
    for await (const m of client.messages.listAutoPaging({ limit: 1000 })) ids.push(m.id);
    expect(ids).toEqual(["a", "b"]);
    expect(calls).toHaveLength(1);
  });

  it("pages through items made in the same instant", async () => {
    const at = "2026-12-09T10:00:00.000Z";
    const { client, calls } = fake(
      json(200, { data: [message({ id: "m3", createdAt: at }), message({ id: "m2", createdAt: at })], hasMore: true }),
      json(200, { data: [message({ id: "m1", createdAt: at })], hasMore: false }),
    );
    const ids: string[] = [];
    for await (const m of client.messages.listAutoPaging()) ids.push(m.id);
    expect(ids).toEqual(["m3", "m2", "m1"]);
    expect(calls.map((c) => [c.url.searchParams.get("before"), c.url.searchParams.get("beforeId")])).toEqual([[null, null], [at, "m2"]]);
  });

  it("pages events by their created time and id", async () => {
    const ev = (id: string, created: string) => ({ id, type: "message.sent", created, data: {} });
    const { client, calls } = fake(json(200, { data: [ev("e1", "2026-12-09T10:00:00.000Z")], hasMore: true }), json(200, { data: [], hasMore: false }));
    const ids: string[] = [];
    for await (const e of client.events.listAutoPaging()) ids.push(e.id);
    expect(ids).toEqual(["e1"]);
    expect(calls[1]!.url.searchParams.get("before")).toBe("2026-12-09T10:00:00.000Z");
    expect(calls[1]!.url.searchParams.get("beforeId")).toBe("e1");
  });

  it("pages templates and campaigns too", async () => {
    const at = "2026-12-09T10:00:00.000Z";
    const pages = () => [json(200, { data: [{ id: "a", createdAt: at }], hasMore: true }), json(200, { data: [{ id: "b", createdAt: at }], hasMore: false })];
    const { client, calls } = fake(...pages(), ...pages());
    const ids: string[] = [];
    for await (const t of client.templates.listAutoPaging({ status: "approved" })) ids.push(t.id);
    for await (const c of client.campaigns.listAutoPaging()) ids.push(c.id);
    expect(ids).toEqual(["a", "b", "a", "b"]);
    expect(Object.fromEntries(calls[1]!.url.searchParams)).toEqual({ status: "approved", before: at, beforeId: "a" });
    expect(Object.fromEntries(calls[3]!.url.searchParams)).toEqual({ before: at, beforeId: "a" });
  });

  it("reads an unpaged list in one call", async () => {
    const { client, calls } = fake(json(200, { data: [{ id: "n1" }, { id: "n2" }] }));
    const ids: string[] = [];
    for await (const n of client.numbers.listAutoPaging()) ids.push(n.id);
    expect(ids).toEqual(["n1", "n2"]);
    expect(calls).toHaveLength(1);
  });

  it("asks for no page it does not need", async () => {
    const { client, calls } = fake(json(200, { data: [message({ id: "a" }), message({ id: "b" })], hasMore: true }));
    for await (const m of client.messages.listAutoPaging()) if (m.id === "a") break;
    expect(calls).toHaveLength(1);
  });
});
