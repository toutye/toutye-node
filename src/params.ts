// What each call takes, with the API's own field names. Times may be ISO 8601 strings or Dates.

export type MessageType =
  | "text"
  | "image"
  | "video"
  | "audio"
  | "document"
  | "sticker"
  | "location"
  | "contacts"
  | "interactive"
  | "reaction"
  | "template";

export interface MediaParams {
  /** The id of a file you uploaded with files.upload. */
  fileId?: string;
  /** Or a public https link to the file. */
  link?: string;
  caption?: string;
  filename?: string;
}

export interface SendMessageParams {
  /** The id of your number that sends. */
  from?: string;
  /** The recipient's phone in international form, like +2250700000000. */
  to?: string;
  /** Or answer inside a conversation. */
  conversationId?: string;
  type: MessageType;
  text?: { body: string; previewUrl?: boolean };
  image?: MediaParams;
  video?: MediaParams;
  audio?: MediaParams;
  document?: MediaParams;
  sticker?: MediaParams;
  location?: { latitude: number; longitude: number; name?: string; address?: string };
  contacts?: Array<Record<string, unknown>>;
  interactive?: Record<string, unknown>;
  reaction?: { messageId: string; emoji: string };
  /** An approved template, by id or by name and language, with its blanks. */
  template?: { id?: string; name?: string; language?: string; parameters?: string[]; components?: Array<Record<string, unknown>> };
  /** Send later. */
  scheduledAt?: string | Date;
  /** States that this person agreed to marketing: how, and when (without it, now). Not with a test key. */
  consent?: { note: string; at?: string | Date };
  /** Your own reference, returned on the message and its events. */
  clientRef?: string;
  /** The same key sends once. */
  idempotencyKey?: string;
}

export interface SendBatchParams {
  messages: SendMessageParams[];
}

export interface PageParams {
  /** How many items (default and most: the account's list maximum). */
  limit?: number;
  /** Items created before this time: the createdAt of the last item you have. */
  before?: string | Date;
  /** With before: the id of the last item you have, so items created at the same instant are not skipped. */
  beforeId?: string;
}

export interface MessageListParams extends PageParams {
  /** scheduled, queued, sending, sent, delivered, read, failed, cancelled or received. */
  status?: string;
  direction?: "in" | "out";
  /** The id of your number. */
  from?: string;
  conversationId?: string;
  contactId?: string;
  clientRef?: string;
  /** Items created at or after this time. */
  since?: string | Date;
}

export interface ContactCreateParams {
  phone: string;
  name?: string;
  email?: string;
  language?: string;
  fields?: Record<string, string>;
  tags?: string[];
}

export interface ContactUpdateParams extends Omit<ContactCreateParams, "phone" | "fields"> {
  /** Only the fields named here change; null removes one. */
  fields?: Record<string, string | null>;
}

export interface ContactListParams extends PageParams {
  search?: string;
  tag?: string;
  phone?: string;
  /** true: only the people whose data was erased. They are left out otherwise. */
  erased?: boolean;
}

export interface ContactConsentParams {
  consent?: "granted" | "withdrawn";
  optedOut?: boolean;
  proof?: Record<string, unknown>;
}

export interface ConversationListParams extends PageParams {
  status?: "open" | "snoozed" | "closed";
  numberId?: string;
  contactId?: string;
  handler?: "human" | "assistant" | "bot";
}

export interface ConversationGetParams {
  /** How many of its latest messages to include. hasMore says that there are older ones. */
  limit?: number;
}

export interface HandoverParams {
  reason?: string;
}

export interface TemplateCreateParams {
  numberId: string;
  /** Lower case letters, digits and _. */
  name: string;
  language: string;
  category: "marketing" | "utility" | "authentication";
  components: Array<Record<string, unknown>>;
}

export interface TemplateListParams extends PageParams {
  status?: string;
  language?: string;
  name?: string;
}

export interface CampaignCreateParams {
  name: string;
  numberId: string;
  templateId: string;
  variables?: Record<string, string>;
  audience: { groupIds?: string[]; contactIds?: string[] };
  scheduledAt?: string | Date;
  ratePerMinute?: number;
}

export interface CampaignListParams extends PageParams {
  status?: string;
}

export interface FileUploadParams {
  /** The file's bytes. */
  file: Blob | ArrayBuffer | Uint8Array;
  /** The file name, like menu.pdf. */
  name: string;
  /** Its type, like image/jpeg. Defaults to the Blob's type, then a guess from the name. */
  contentType?: string;
}

export interface PriceQuoteParams {
  to: string;
  category: "marketing" | "utility" | "authentication" | "service";
  inServiceWindow?: boolean;
  numberId?: string;
}

export type WebhookEventType =
  | "message.received"
  | "message.sent"
  | "message.delivered"
  | "message.read"
  | "message.failed"
  | "conversation.opened"
  | "conversation.closed"
  | "contact.opted_out"
  | "contact.opted_in"
  | "contact.erased"
  | "contact.block_lifted"
  | "template.status_changed"
  | "campaign.finished"
  | "number.status_changed"
  | "number.quality_changed"
  | "wallet.low_balance"
  | "wallet.top_up_received";

export interface WebhookEndpointCreateParams {
  /** Your https address that receives the events. */
  url: string;
  /** The events to receive, or ["*"] for all. */
  events: Array<WebhookEventType | "*">;
}

export interface EventListParams extends PageParams {
  type?: WebhookEventType;
}
