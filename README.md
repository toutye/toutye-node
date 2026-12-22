# Toutye for Node.js

The official library for the [Toutye API](https://api.toutye.com/openapi.json): send and receive
WhatsApp messages, manage contacts, templates and campaigns, and check webhooks. TypeScript types
included. Node 18 or later; no runtime dependencies.

## Install

```sh
npm install toutye
```

## Send a text

```ts
import Toutye from "toutye"; // or: const Toutye = require("toutye");

const toutye = new Toutye({ apiKey: process.env.TOUTYE_API_KEY }); // TOUTYE_API_KEY is read by default

const message = await toutye.messages.send({
  from: "num_...", // the id of your number (toutye.numbers.list())
  to: "+2250700000000",
  type: "text",
  text: { body: "Your order is ready." },
});
console.log(message.id, message.status); // msg_... queued

const later = await toutye.messages.get(message.id); // sent, delivered, read or failed
```

WhatsApp lets you send free text only within 24 hours of the person's last message. Outside that
window, send an approved template.

## Send a template

```ts
await toutye.messages.send({
  from: "num_...",
  to: "+2250700000000",
  type: "template",
  template: { name: "order_ready", language: "fr", parameters: ["Awa", "A-1042"] },
});
```

## Lists

A list call returns one page, newest first: `{ data: [...], hasMore }`. While `hasMore` is true,
ask for the next page with `before` (the `createdAt` of the last item you have) and `beforeId`
(its `id`); events use their `created` time. `listAutoPaging` walks every page for you:

```ts
const page = await toutye.messages.list({ limit: 50, direction: "in" });

for await (const m of toutye.messages.listAutoPaging({ direction: "in" })) {
  console.log(m.id, m.status);
}
```

Numbers and webhook endpoints are not paged: their `listAutoPaging` makes one call. A conversation
from `conversations.get` holds its latest messages; when its `hasMore` is true, ask for the older
ones with `messages.list({ conversationId, before, beforeId })`, from the first message you have.

## Check a webhook

Toutye signs each delivery. Pass the raw body, exactly as received, with the headers and your
endpoint's signing secret. You get the typed event, or a `SignatureError`.

```ts
import express from "express";
import Toutye, { SignatureError } from "toutye";

const app = express();
app.post("/toutye", express.raw({ type: "application/json" }), (req, res) => {
  try {
    const event = Toutye.webhooks.verify(req.body, req.headers, process.env.TOUTYE_WEBHOOK_SECRET!);
    if (event.type === "endpoint.verification") return res.json({ challenge: event.data.challenge });
    if (event.type === "message.delivered") console.log(event.data.messageId);
    res.sendStatus(200);
  } catch (e) {
    if (e instanceof SignatureError) return res.sendStatus(400);
    throw e;
  }
});
```

When you add the address or press Verify, Toutye posts `endpoint.verification`: answer 200 with its
`challenge`, as above, or the address stays unverified and gets no events.

The check: `Toutye-Timestamp` is Unix seconds; `Toutye-Signature` is `v1=<hex>`, or several
separated by commas while a secret change overlaps; hex is HMAC-SHA256 of
`<timestamp>.<raw body>` with the secret. A timestamp more than `tolerance` seconds (default 300)
from now is refused. Event ids repeat when a delivery is retried: skip ids you have seen. An event
of a type this version does not know is returned as it came. On `contact.erased`, erase your own
copy of that person too.

## Errors

Every error is a `ToutyeError` with `status`, `code` (stable, build on it), `message` (the API's
own words), `field` and `requestId` (the answer's `X-Request-Id`: quote it to Toutye support).

| Status | Class |
| --- | --- |
| 400, 422 | `ValidationError` |
| 401 | `AuthenticationError` |
| 403 | `PermissionError` |
| 404 | `NotFoundError` |
| 409 | `ConflictError` |
| 429 | `RateLimitError` (with `retryAfter`, seconds) |
| 5xx | `ServerError` |
| no answer | `ConnectionError` |
| other (402 wallet empty, 413 file too big) | `ToutyeError` |

```ts
import { NotFoundError, ToutyeError } from "toutye";

try {
  await toutye.messages.get("msg_missing");
} catch (e) {
  if (e instanceof NotFoundError) console.log("no such message");
  else if (e instanceof ToutyeError) console.log(e.status, e.code, e.message);
  else throw e;
}
```

## Retries and sending once

The library retries a 429 (after its `Retry-After`), a 5xx and a connection error, waiting 0.5 s,
then 1 s, 2 s ... (at most 8 s), up to `maxRetries` times. It retries only calls that cannot act
twice: GET, DELETE, and POSTs that carry an `Idempotency-Key`. `messages.send` and
`messages.sendBatch` add a random key when you give none, so a retry never sends twice. A batch's
key covers each message by its place in the list; a message may also carry its own
`idempotencyKey`. Give your own key to make your retries safe too:

```ts
await toutye.messages.send({ to, type: "text", text: { body: "Hi" } }, { idempotencyKey: "order-1042" });
```

## Options

```ts
new Toutye({
  apiKey: "...",            // default: process.env.TOUTYE_API_KEY
  baseUrl: "https://api.toutye.com", // the default
  timeout: 30_000,          // ms per attempt
  maxRetries: 2,
  fetch: customFetch,       // default: global fetch
});
```

Each call also takes `{ timeout, maxRetries, signal, idempotencyKey }` as its last argument.

A `tt_live_` key sends real messages; a `tt_test_` key only reaches your test phones.

Money is an integer count of micros (1,000,000 micros = 1 unit of your wallet currency). Times
are ISO 8601 strings; where you pass a time you may also pass a `Date`.

## Files

```ts
import { readFile } from "node:fs/promises";

const file = await toutye.files.upload({ file: await readFile("menu.pdf"), name: "menu.pdf" });
await toutye.messages.send({ to, type: "document", document: { fileId: file.id, filename: "menu.pdf" } });
```

The bytes are the request body, with the file's type as `Content-Type` (from `contentType`, a
`Blob`'s type, or the name).

## Example

`examples/send.ts` sends a real text and waits for it to be delivered:

```sh
npm run build
TOUTYE_API_KEY=... TOUTYE_TO=+15550001111 node examples/send.ts
```

## Licence

MIT
