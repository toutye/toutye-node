# Changelog

## 1.1.0 — 2026-12-22

- New: `campaigns.cancel` stops a scheduled, running or paused campaign.
- New: `campaigns.list` and `templates.list` are paged (`limit`, `before`, `beforeId`, `hasMore`), and their
  `listAutoPaging` walks every page.
- New: `contacts.list({ erased: true })` lists the people whose data was erased; `Contact.erasedAt` says when.
- New: `consent` on a message, and `null` in `contacts.update({ fields })` to remove a field.
- New events: `contact.erased` and `contact.block_lifted`. Every event carries `livemode`.
- New fields: `ConversationWithMessages.hasMore`, `WebhookEndpoint.mode`, `Campaign.stopReason`, `Contact.username`,
  `Number.newPeoplePerDay`, `newPeopleLeft` and `limitKnown`, and `numberId` and `clientRef` on message events.
  Deleting a webhook endpoint answers with `eventsNotSent`.
- Changed types: `phone` can be `null`, as the API already sends it for a person who shares no phone.
- Fixed: `messages.sendBatch` with your own `idempotencyKey` sent the messages again when called twice: the library gave
  each message a new random key. The call's key now covers every message without a key of its own.
- The webhook example answers the `endpoint.verification` challenge, so an address can be verified.
- Keys are shown as they are: `tt_live_` and `tt_test_`.
- The staging address is gone from the documentation: it does not exist.

## 1.0.1 — 2026-12-10

- Published from GitHub Actions with npm provenance: the package page shows the exact source commit and build.

## 1.0.0 — 2026-12-09

First release: every operation of the Toutye API (messages, contacts, conversations, templates,
campaigns, files, account, numbers, wallet, pricing, webhook endpoints, events), typed models,
typed errors, retries with idempotency keys, auto-paging lists and webhook signature checks.
