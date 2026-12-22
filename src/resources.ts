import { randomUUID } from "node:crypto";
import { type Core, type Query, type RequestOptions, toIso } from "./core";
import type * as P from "./params";
import type * as T from "./types";

const id = (v: string) => encodeURIComponent(v);

/**
 * Every item of a list, page after page. Paged lists answer `hasMore`; while it is true the next
 * page is asked with `before` = the last item's time (createdAt; created for events) and
 * `beforeId` = its id. Numbers and webhook endpoints are not paged: one call.
 */
async function* autoPage<I extends { id: string }>(
  load: (query: Query) => Promise<{ data: I[]; hasMore?: boolean }>,
  query: Query,
  cursor: "createdAt" | "created" | null,
): AsyncGenerator<I, void, undefined> {
  let q: Query = { ...query };
  for (;;) {
    const page = await load(q);
    yield* page.data;
    const last = page.data[page.data.length - 1];
    if (!cursor || page.hasMore !== true || !last) return;
    const before = (last as unknown as Record<string, string | undefined>)[cursor];
    if (!before) return;
    q = { ...q, before, beforeId: last.id };
  }
}

const dates = <Q extends object>(q: Q | undefined, ...keys: string[]): Query => {
  const out: Query = { ...(q as Query | undefined) };
  for (const k of keys) {
    const v = out[k];
    if (v instanceof Date) out[k] = toIso(v);
  }
  return out;
};

export class Messages {
  constructor(private readonly core: Core) {}

  /** Send a message. An Idempotency-Key is added when you give none, so a retry never sends twice. */
  send(params: P.SendMessageParams, options?: RequestOptions): Promise<T.Message> {
    const key = options?.idempotencyKey ?? params.idempotencyKey ?? randomUUID();
    const body = { ...params, idempotencyKey: key };
    return this.core.request({ method: "POST", path: "/v1/messages", body, headers: { "idempotency-key": key }, options });
  }

  /**
   * Send many messages. The call's Idempotency-Key covers each of them by its place in the list, so
   * the same list with the same key sends once. A message with its own idempotencyKey keeps it.
   */
  sendBatch(params: P.SendBatchParams, options?: RequestOptions): Promise<T.BatchAnswer> {
    const key = options?.idempotencyKey ?? randomUUID();
    return this.core.request({ method: "POST", path: "/v1/messages/batch", body: { messages: params.messages }, headers: { "idempotency-key": key }, options });
  }

  list(params?: P.MessageListParams, options?: RequestOptions): Promise<T.MessageList> {
    return this.core.request({ method: "GET", path: "/v1/messages", query: dates(params, "before", "since"), options });
  }

  listAutoPaging(params?: P.MessageListParams, options?: RequestOptions): AsyncGenerator<T.Message, void, undefined> {
    return autoPage((q) => this.list(q as P.MessageListParams, options), dates(params, "before", "since"), "createdAt");
  }

  get(messageId: string, options?: RequestOptions): Promise<T.Message> {
    return this.core.request({ method: "GET", path: `/v1/messages/${id(messageId)}`, options });
  }

  /** Cancel a scheduled message before it goes to WhatsApp. */
  cancel(messageId: string, options?: RequestOptions): Promise<T.Message> {
    return this.core.request({ method: "POST", path: `/v1/messages/${id(messageId)}/cancel`, options });
  }

  /** Erase a message's content. */
  erase(messageId: string, options?: RequestOptions): Promise<T.Message> {
    return this.core.request({ method: "DELETE", path: `/v1/messages/${id(messageId)}`, options });
  }
}

export class Contacts {
  constructor(private readonly core: Core) {}

  create(params: P.ContactCreateParams, options?: RequestOptions): Promise<T.Contact> {
    return this.core.request({ method: "POST", path: "/v1/contacts", body: params, options });
  }

  list(params?: P.ContactListParams, options?: RequestOptions): Promise<T.ContactList> {
    return this.core.request({ method: "GET", path: "/v1/contacts", query: dates(params, "before"), options });
  }

  listAutoPaging(params?: P.ContactListParams, options?: RequestOptions): AsyncGenerator<T.Contact, void, undefined> {
    return autoPage((q) => this.list(q as P.ContactListParams, options), dates(params, "before"), "createdAt");
  }

  get(contactId: string, options?: RequestOptions): Promise<T.Contact> {
    return this.core.request({ method: "GET", path: `/v1/contacts/${id(contactId)}`, options });
  }

  update(contactId: string, params: P.ContactUpdateParams, options?: RequestOptions): Promise<T.Contact> {
    return this.core.request({ method: "PATCH", path: `/v1/contacts/${id(contactId)}`, body: params, options });
  }

  /** Ask to erase a person's data. It is done within minutes: the event contact.erased says when. */
  delete(contactId: string, options?: RequestOptions): Promise<T.ContactErase> {
    return this.core.request({ method: "DELETE", path: `/v1/contacts/${id(contactId)}`, options });
  }

  setConsent(contactId: string, params: P.ContactConsentParams, options?: RequestOptions): Promise<T.Contact> {
    return this.core.request({ method: "POST", path: `/v1/contacts/${id(contactId)}/consent`, body: params, options });
  }
}

export class Conversations {
  constructor(private readonly core: Core) {}

  list(params?: P.ConversationListParams, options?: RequestOptions): Promise<T.ConversationList> {
    return this.core.request({ method: "GET", path: "/v1/conversations", query: dates(params, "before"), options });
  }

  listAutoPaging(params?: P.ConversationListParams, options?: RequestOptions): AsyncGenerator<T.Conversation, void, undefined> {
    return autoPage((q) => this.list(q as P.ConversationListParams, options), dates(params, "before"), "createdAt");
  }

  get(conversationId: string, params?: P.ConversationGetParams, options?: RequestOptions): Promise<T.ConversationWithMessages> {
    return this.core.request({ method: "GET", path: `/v1/conversations/${id(conversationId)}`, query: { ...params }, options });
  }

  close(conversationId: string, options?: RequestOptions): Promise<T.Conversation> {
    return this.core.request({ method: "POST", path: `/v1/conversations/${id(conversationId)}/close`, options });
  }

  /** Hand the conversation over to a person. */
  handover(conversationId: string, params: P.HandoverParams = {}, options?: RequestOptions): Promise<T.Conversation> {
    return this.core.request({ method: "POST", path: `/v1/conversations/${id(conversationId)}/handover`, body: params, options });
  }
}

export class Templates {
  constructor(private readonly core: Core) {}

  create(params: P.TemplateCreateParams, options?: RequestOptions): Promise<T.Template> {
    return this.core.request({ method: "POST", path: "/v1/templates", body: params, options });
  }

  list(params?: P.TemplateListParams, options?: RequestOptions): Promise<T.TemplateList> {
    return this.core.request({ method: "GET", path: "/v1/templates", query: dates(params, "before"), options });
  }

  listAutoPaging(params?: P.TemplateListParams, options?: RequestOptions): AsyncGenerator<T.Template, void, undefined> {
    return autoPage((q) => this.list(q as P.TemplateListParams, options), dates(params, "before"), "createdAt");
  }

  get(templateId: string, options?: RequestOptions): Promise<T.Template> {
    return this.core.request({ method: "GET", path: `/v1/templates/${id(templateId)}`, options });
  }

  delete(templateId: string, options?: RequestOptions): Promise<T.Deleted> {
    return this.core.request({ method: "DELETE", path: `/v1/templates/${id(templateId)}`, options });
  }
}

export class Campaigns {
  constructor(private readonly core: Core) {}

  create(params: P.CampaignCreateParams, options?: RequestOptions): Promise<T.Campaign> {
    return this.core.request({ method: "POST", path: "/v1/campaigns", body: params, options });
  }

  list(params?: P.CampaignListParams, options?: RequestOptions): Promise<T.CampaignList> {
    return this.core.request({ method: "GET", path: "/v1/campaigns", query: dates(params, "before"), options });
  }

  listAutoPaging(params?: P.CampaignListParams, options?: RequestOptions): AsyncGenerator<T.Campaign, void, undefined> {
    return autoPage((q) => this.list(q as P.CampaignListParams, options), dates(params, "before"), "createdAt");
  }

  get(campaignId: string, options?: RequestOptions): Promise<T.Campaign> {
    return this.core.request({ method: "GET", path: `/v1/campaigns/${id(campaignId)}`, options });
  }

  launch(campaignId: string, options?: RequestOptions): Promise<T.Campaign> {
    return this.core.request({ method: "POST", path: `/v1/campaigns/${id(campaignId)}/launch`, options });
  }

  pause(campaignId: string, options?: RequestOptions): Promise<T.Campaign> {
    return this.core.request({ method: "POST", path: `/v1/campaigns/${id(campaignId)}/pause`, options });
  }

  /** Stop a scheduled, running or paused campaign for good. */
  cancel(campaignId: string, options?: RequestOptions): Promise<T.Campaign> {
    return this.core.request({ method: "POST", path: `/v1/campaigns/${id(campaignId)}/cancel`, options });
  }
}

const TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  mp4: "video/mp4",
  "3gp": "video/3gpp",
  mp3: "audio/mpeg",
  ogg: "audio/ogg",
  opus: "audio/ogg",
  aac: "audio/aac",
  amr: "audio/amr",
  m4a: "audio/mp4",
  pdf: "application/pdf",
};

/** A file's type from its name, else application/octet-stream. */
export function guessType(name: string): string {
  return TYPES[name.split(".").pop()?.toLowerCase() ?? ""] ?? "application/octet-stream";
}

export class Files {
  constructor(private readonly core: Core) {}

  /** Upload a file: its bytes are the body, with its type as Content-Type. Use the id as fileId. */
  upload(params: P.FileUploadParams, options?: RequestOptions): Promise<T.File> {
    const blobType = typeof Blob !== "undefined" && params.file instanceof Blob ? params.file.type : "";
    const contentType = params.contentType ?? (blobType || guessType(params.name));
    return this.core.request({
      method: "POST",
      path: "/v1/files",
      query: { name: params.name },
      raw: { data: params.file as BodyInit, contentType },
      options,
    });
  }
}

export class Account {
  constructor(private readonly core: Core) {}

  get(options?: RequestOptions): Promise<T.Account> {
    return this.core.request({ method: "GET", path: "/v1/account", options });
  }

  balance(options?: RequestOptions): Promise<T.Balance> {
    return this.core.request({ method: "GET", path: "/v1/account/balance", options });
  }
}

export class Numbers {
  constructor(private readonly core: Core) {}

  list(options?: RequestOptions): Promise<T.NumberList> {
    return this.core.request({ method: "GET", path: "/v1/numbers", options });
  }

  /** All numbers (this list is not paged: one call). */
  listAutoPaging(options?: RequestOptions): AsyncGenerator<T.Number, void, undefined> {
    return autoPage(() => this.list(options), {}, null);
  }
}

export class Wallet {
  constructor(private readonly core: Core) {}

  get(options?: RequestOptions): Promise<T.Wallet> {
    return this.core.request({ method: "GET", path: "/v1/wallet", options });
  }
}

export class Pricing {
  constructor(private readonly core: Core) {}

  /** The price of one message to this phone, in micros. */
  quote(params: P.PriceQuoteParams, options?: RequestOptions): Promise<T.PriceQuote> {
    return this.core.request({ method: "GET", path: "/v1/pricing/quote", query: { ...params }, options });
  }
}

export class WebhookEndpoints {
  constructor(private readonly core: Core) {}

  /** Add an address. The answer carries its signing secret, once. */
  create(params: P.WebhookEndpointCreateParams, options?: RequestOptions): Promise<T.WebhookEndpointCreated> {
    return this.core.request({ method: "POST", path: "/v1/webhook-endpoints", body: params, options });
  }

  list(options?: RequestOptions): Promise<T.WebhookEndpointList> {
    return this.core.request({ method: "GET", path: "/v1/webhook-endpoints", options });
  }

  /** All addresses (this list is not paged: one call). */
  listAutoPaging(options?: RequestOptions): AsyncGenerator<T.WebhookEndpoint, void, undefined> {
    return autoPage(() => this.list(options), {}, null);
  }

  /** Prove ownership again: Toutye posts a challenge that your address echoes. */
  verify(endpointId: string, options?: RequestOptions): Promise<T.WebhookEndpoint> {
    return this.core.request({ method: "POST", path: `/v1/webhook-endpoints/${id(endpointId)}/verify`, options });
  }

  /** Remove an address. The answer says how many waiting events it will not get. */
  delete(endpointId: string, options?: RequestOptions): Promise<T.WebhookEndpointDeleted> {
    return this.core.request({ method: "DELETE", path: `/v1/webhook-endpoints/${id(endpointId)}`, options });
  }
}

export class Events {
  constructor(private readonly core: Core) {}

  list(params?: P.EventListParams, options?: RequestOptions): Promise<T.EventList> {
    return this.core.request({ method: "GET", path: "/v1/events", query: dates(params, "before"), options });
  }

  /** Every event, paged on its `created` time and id. */
  listAutoPaging(params?: P.EventListParams, options?: RequestOptions): AsyncGenerator<T.Event, void, undefined> {
    return autoPage((q) => this.list(q as P.EventListParams, options), dates(params, "before"), "created");
  }
}
