// Models of the Toutye API, generated from its OpenAPI description (component schemas).
// Times are ISO 8601 strings. Money is an integer count of micros (1,000,000 = 1 unit).

/** An error: a stable code and a plain message. */
export interface ErrorBody {
  error: {
    /** A stable code, like to_missing or rate_limited. Build on this. */
    code: string;
    /** What happened and what to do, in plain words. */
    message: string;
    /** The request field at fault, when there is one. */
    field?: string;
  };
}

/** A WhatsApp message, sent or received. */
export interface Message {
  id: string;
  conversationId: string | null;
  contactId: string | null;
  /** The id of your number that sent or received it. */
  from: string;
  /** The recipient's phone, for messages you send; null for messages received. */
  to: string | null;
  /** out (sent by you) or in (received). */
  direction: string;
  /** text, image, video, audio, document, sticker, location, contacts, interactive, reaction, template, ... */
  type: string;
  /** The message in WhatsApp Cloud API form; null once erased. */
  content: Record<string, unknown> | null;
  /** scheduled, queued, sending, sent, delivered, read, failed, cancelled (out), or received (in). */
  status: string;
  /** Why it failed, when it failed. */
  error: {
    code: string;
    message: string | null;
  } | null;
  /** Meta's pricing category: marketing, utility, authentication or service. */
  category: string | null;
  /** What it cost, in micros of your wallet currency. */
  priceMicros: number | null;
  /** Where it came from: console, api, campaign, auto_reply, assistant, bot, sandbox or system. */
  source: string;
  /** Your own reference, as you sent it. */
  clientRef: string | null;
  /** When it is to be sent, for a scheduled message. */
  scheduledAt: string | null;
  /** When WhatsApp accepted it. */
  sentAt: string | null;
  /** When it reached the phone. */
  deliveredAt: string | null;
  /** When the person read it. */
  readAt: string | null;
  /** When it failed. */
  failedAt: string | null;
  /** When its content was erased. */
  erasedAt: string | null;
  /** When Toutye received or admitted it. */
  createdAt: string;
}

/** Messages, newest first. */
export interface MessageList {
  data: Array<Message>;
  /** true when there is another page: ask again with before and beforeId set from the last item. */
  hasMore: boolean;
}

/** One message of a batch: the message admitted, or why it was refused. */
export type BatchResult = ({
  /** Its place in the request, from 0. */
  index: number;
  ok: true;
  message: Message;
} | {
  /** Its place in the request, from 0. */
  index: number;
  ok: false;
  error: {
    /** A stable code, like to_missing or rate_limited. Build on this. */
    code: string;
    /** What happened and what to do, in plain words. */
    message: string;
    /** The request field at fault, when there is one. */
    field?: string;
  };
});

/** What happened to each message of a batch. */
export interface BatchAnswer {
  /** How many messages were admitted. */
  accepted: number;
  /** How many were refused. */
  refused: number;
  /** One result per message, in the order sent. */
  results: Array<BatchResult>;
}

/** A person you message. */
export interface Contact {
  id: string;
  /** International form, like +2250700000000. Null for a person who writes from a WhatsApp username and shares no phone, and for an erased one. */
  phone: string | null;
  /** The WhatsApp username, without @, when the person has one. */
  username: string | null;
  name: string | null;
  email: string | null;
  language: string | null;
  /** ISO country code, from the phone. */
  country: string | null;
  /** Your own fields, as names and values. */
  fields: Record<string, string>;
  tags: Array<string>;
  /** Marketing consent: granted, withdrawn or unknown. */
  consent: string;
  /** true when the person asked to get no marketing (STOP). */
  optedOut: boolean;
  /** true while a privacy restriction stops all processing. */
  restricted: boolean;
  /** When the person last wrote. */
  lastSeenAt: string | null;
  /** When this person's data was erased, on their request; null for everyone else. Their phone, name and details are empty then: erase your own copy too. */
  erasedAt: string | null;
  /** When the contact was created. */
  createdAt: string;
  /** When it last changed. */
  updatedAt: string;
}

/** Contacts, newest first. */
export interface ContactList {
  data: Array<Contact>;
  /** true when there is another page: ask again with before and beforeId set from the last item. */
  hasMore: boolean;
}

/** An erase request, done within minutes. */
export interface ContactErase {
  /** The contact's id. */
  id: string;
  erase: "requested";
  /** The erase request's id. */
  requestId: string;
}

/** A conversation with one person on one of your numbers. */
export interface Conversation {
  id: string;
  /** The number this conversation is on. */
  numberId: string;
  contactId: string;
  /** The person's phone (null when WhatsApp shares none), username and name. */
  contact: {
    phone: string | null;
    username: string | null;
    name: string | null;
  };
  /** open, snoozed or closed. */
  status: string;
  /** Who answers now: human, assistant or bot. */
  handler: string;
  /** The team member it is assigned to. */
  assigneeId: string | null;
  /** The team it is routed to. */
  teamId: string | null;
  /** low, normal, high or urgent. */
  priority: string;
  tags: Array<string>;
  /** When the person last wrote: the 24-hour service window runs from here. */
  lastInboundAt: string | null;
  /** When the last message went either way. */
  lastMessageAt: string | null;
  /** When it was closed. */
  closedAt: string | null;
  /** When it opened. */
  createdAt: string;
}

/** Conversations, newest first. */
export interface ConversationList {
  data: Array<Conversation>;
  /** true when there is another page: ask again with before and beforeId set from the last item. */
  hasMore: boolean;
}

/** A conversation with its newest messages. */
export interface ConversationWithMessages {
  id: string;
  /** The number this conversation is on. */
  numberId: string;
  contactId: string;
  /** The person's phone (null when WhatsApp shares none), username and name. */
  contact: {
    phone: string | null;
    username: string | null;
    name: string | null;
  };
  /** open, snoozed or closed. */
  status: string;
  /** Who answers now: human, assistant or bot. */
  handler: string;
  /** The team member it is assigned to. */
  assigneeId: string | null;
  /** The team it is routed to. */
  teamId: string | null;
  /** low, normal, high or urgent. */
  priority: string;
  tags: Array<string>;
  /** When the person last wrote: the 24-hour service window runs from here. */
  lastInboundAt: string | null;
  /** When the last message went either way. */
  lastMessageAt: string | null;
  /** When it was closed. */
  closedAt: string | null;
  /** When it opened. */
  createdAt: string;
  /** The newest messages, oldest first. */
  messages: Array<Message>;
  /** true when the conversation has older messages: read them with GET /v1/messages?conversationId=, before and beforeId set from the first one here. */
  hasMore: boolean;
}

/** A message template approved (or waiting) at Meta. */
export interface Template {
  id: string;
  name: string;
  /** Language code, like en or fr. */
  language: string;
  /** marketing, utility or authentication. */
  category: string;
  /** Header, body, footer and buttons, in WhatsApp Cloud API form. */
  components: Array<Record<string, unknown>>;
  /** draft, staff_review, staff_rejected, submitted, approved, rejected, paused or disabled. */
  status: string;
  /** Why it was refused. */
  rejectedReason: string | null;
  /** Meta's quality: GREEN, YELLOW, RED or UNKNOWN. */
  quality: string | null;
  /** When it was created. */
  createdAt: string;
  /** When it last changed. */
  updatedAt: string;
}

/** Templates, newest first. */
export interface TemplateList {
  data: Array<Template>;
  /** true when there is another page: ask again with before and beforeId set from the last item. */
  hasMore: boolean;
}

/** The item was deleted. */
export interface Deleted {
  id: string;
  deleted: true;
}

/** The address was deleted. */
export interface WebhookEndpointDeleted {
  id: string;
  deleted: true;
  /** Events that still waited for this address: they are never sent. */
  eventsNotSent: number;
}

/** A template sent to many contacts. */
export interface Campaign {
  id: string;
  name: string;
  /** The number that sends. */
  numberId: string;
  /** The message, or its A/B versions. */
  versions: Array<{
    /** A, B, ... */
    key: string;
    templateId: string;
    /** The blanks and what fills them, like { "body.1": "contact:name" }. */
    variables: Record<string, string>;
    /** Percent of the audience that gets this version. */
    share: number;
  }>;
  /** Who it goes to. */
  audience: {
    groupIds?: Array<string>;
    contactIds?: Array<string>;
    importId?: string;
  };
  /** draft, scheduled, running, paused, done or cancelled. */
  status: string;
  /** Why it paused by itself, when it did: spend_cap, wallet_empty, number_paused, ... */
  stopReason: string | null;
  /** When it starts, when scheduled. */
  scheduledAt: string | null;
  /** Messages a minute; null follows the number's own pace. */
  ratePerMinute: number | null;
  /** Counts of people: waiting, sent, delivered, read, replied, failed, ... A list gives them as they were when the sending ended; the campaign itself, as they are now. A sent message is one WhatsApp took and did not report as failed. */
  totals: Record<string, number>;
  /** What it cost so far, in micros of your wallet currency. */
  costMicros: number;
  /** When it started sending. */
  startedAt: string | null;
  /** When it finished or was cancelled. */
  endedAt: string | null;
  /** When it was created. */
  createdAt: string;
}

/** Campaigns, newest first. */
export interface CampaignList {
  data: Array<Campaign>;
  /** true when there is another page: ask again with before and beforeId set from the last item. */
  hasMore: boolean;
}

/** A file uploaded for messages. */
export interface File {
  /** Use it as fileId when you send a message. */
  id: string;
  name: string;
  /** The file's type, like image/jpeg. */
  mime: string;
  /** Size in bytes. */
  size: number;
  /** Virus scan: pending or clean (an infected file is refused). */
  scan: string;
}

/** Your Toutye account. */
export interface Account {
  id: string;
  name: string;
  /** ISO country code. */
  country: string;
  /** trial (no way to a number chosen yet), self_service, assisted or managed. */
  offer: string;
  /** active, suspended or closed. */
  status: string;
  language: string;
  timezone: string;
  /** The wallet currency: USD, EUR or XOF. */
  currency: string;
  /** The mode of the key that made this call. */
  keyMode: "test" | "live";
  /** When the account was opened. */
  createdAt: string;
}

/** The wallet balance. */
export interface Balance {
  currency: string;
  /** What you can spend now, in micros. */
  availableMicros: number;
  /** Money held for sent messages until Meta reports on them, in micros. */
  heldMicros: number;
  /** The available amount, written for people, like $12.50. */
  available: string;
}

/** A WhatsApp number of your account. */
export interface Number {
  /** Use it as from when you send. */
  id: string;
  phone: string;
  /** The name people see on WhatsApp. */
  displayName: string | null;
  /** own (yours), managed (lent by Toutye) or sandbox (the shared free-trial number). */
  kind: string;
  /** pending, code_sent, verified, registered, connected, disconnected or deregistered. */
  status: string;
  /** Meta's quality rating: GREEN, YELLOW, RED or UNKNOWN. */
  qualityRating: string | null;
  /** Meta's limit for the business the number belongs to, shared by all its numbers: TIER_250, TIER_2K, TIER_10K, TIER_100K or TIER_UNLIMITED. null while Meta has not said it. */
  messagingLimit: string | null;
  /** Different people you may write to first in 24 hours. On a managed number, your part of the limit. null without a limit. */
  newPeoplePerDay: number | null;
  /** How many of them are left now. Answers to people who wrote to you are not counted. null without a limit. */
  newPeopleLeft: number | null;
  /** false while Meta has not said its limit: the lowest one counts until then. */
  limitKnown: boolean;
  /** true while sending from this number is paused. */
  paused: boolean;
}

/** Your numbers. */
export interface NumberList {
  data: Array<Number>;
}

/** The wallet balance (older form of GET /v1/account/balance). */
export interface Wallet {
  currency: string;
  /** What you can spend now, in micros. */
  availableMicros: number;
  /** Money held for sent messages, in micros. */
  heldMicros: number;
}

/** The price of one message. */
export interface PriceQuote {
  /** Your wallet currency. */
  currency: string;
  /** The recipient's country, from the phone. */
  country: string | null;
  /** Meta's pricing market; null when the message is free. */
  market: string | null;
  category: string;
  free: boolean;
  /** What your wallet is charged for one message, in micros. */
  priceMicros: number;
}

/** An address of yours that receives events. */
export interface WebhookEndpoint {
  id: string;
  accountId: string;
  url: string;
  /** live: it gets the events of your real numbers. test: those of the free trial. */
  mode: "live" | "test";
  /** The events it receives; "*" means all. */
  events: Array<string>;
  /** unverified, active, paused (by you) or suspended (Toutye stopped it after days without an answer). */
  status: string;
  /** After a secret change, the old secret still signs until this time. */
  previousValidUntil: string | null;
  /** Since when deliveries fail, while they do. */
  failingSince: string | null;
  /** When it was added. */
  createdAt: string;
}

/** A new webhook address, with its signing secret. */
export interface WebhookEndpointCreated {
  id: string;
  accountId: string;
  url: string;
  /** live: it gets the events of your real numbers. test: those of the free trial. */
  mode: "live" | "test";
  /** The events it receives; "*" means all. */
  events: Array<string>;
  /** unverified, active, paused (by you) or suspended (Toutye stopped it after days without an answer). */
  status: string;
  /** After a secret change, the old secret still signs until this time. */
  previousValidUntil: string | null;
  /** Since when deliveries fail, while they do. */
  failingSince: string | null;
  /** When it was added. */
  createdAt: string;
  /** The signing secret, shown only now. Keep it to check the Toutye-Signature header. */
  secret: string;
  /** true when the address answered the challenge. */
  verified: boolean;
  /** Why it is not verified yet, and what to do. */
  problem?: string;
}

/** Your webhook addresses. */
export interface WebhookEndpointList {
  data: Array<WebhookEndpoint>;
}

/** An event, as sent to your webhook addresses. */
export interface Event {
  /** The event's id; the same event sent again keeps it, so use it to skip repeats. */
  id: string;
  /** The event type: see WebhookEvent for each type and its data. */
  type: string;
  /** When it happened (ISO 8601). */
  created: string;
  /** false for an event of the free trial (the shared free-trial number) or a test; true for a real one. */
  livemode: boolean;
  /** What happened; its fields depend on the type (see WebhookEvent). */
  data: Record<string, unknown>;
}

/** Events, newest first. */
export interface EventList {
  data: Array<Event>;
  /** true when there is another page: ask again with before and beforeId set from the last item. */
  hasMore: boolean;
}

export interface MessageReceivedData {
  messageId: string;
  conversationId: string;
  /** The number of yours the person wrote to. */
  numberId: string;
  /** The person's name, when known. */
  name: string | null;
  /** The person's phone; null when WhatsApp shares none. */
  from: string | null;
  /** WhatsApp's id of this person for your business. */
  userId: string | null;
  /** The WhatsApp username, when the person has one. */
  username: string | null;
  type: string;
  /** The message in WhatsApp Cloud API form. */
  content: Record<string, unknown>;
  /** When it arrived (ISO 8601). */
  at: string;
}

export interface MessageReceivedEvent {
  /** The event's id; repeats of the same event keep it. */
  id: string;
  type: "message.received";
  /** When it happened (ISO 8601). */
  created: string;
  /** false for an event of the free trial (the shared free-trial number) or a test; true for a real one. */
  livemode: boolean;
  data: MessageReceivedData;
}

export interface MessageSentData {
  messageId: string;
  conversationId: string | null;
  /** The recipient's phone. */
  to: string | null;
  /** The campaign it belongs to. */
  campaignId: string | null;
  /** The number of yours that sent it. */
  numberId: string;
  /** Your own reference, as you gave it with the message. */
  clientRef: string | null;
  /** When it happened (ISO 8601). */
  at: string;
}

export interface MessageSentEvent {
  /** The event's id; repeats of the same event keep it. */
  id: string;
  type: "message.sent";
  /** When it happened (ISO 8601). */
  created: string;
  /** false for an event of the free trial (the shared free-trial number) or a test; true for a real one. */
  livemode: boolean;
  data: MessageSentData;
}

export interface MessageDeliveredData {
  messageId: string;
  conversationId: string | null;
  /** The recipient's phone. */
  to: string | null;
  /** The campaign it belongs to. */
  campaignId: string | null;
  /** The number of yours that sent it. */
  numberId: string;
  /** Your own reference, as you gave it with the message. */
  clientRef: string | null;
  /** When it happened (ISO 8601). */
  at: string;
}

export interface MessageDeliveredEvent {
  /** The event's id; repeats of the same event keep it. */
  id: string;
  type: "message.delivered";
  /** When it happened (ISO 8601). */
  created: string;
  /** false for an event of the free trial (the shared free-trial number) or a test; true for a real one. */
  livemode: boolean;
  data: MessageDeliveredData;
}

export interface MessageReadData {
  messageId: string;
  conversationId: string | null;
  /** The recipient's phone. */
  to: string | null;
  /** The campaign it belongs to. */
  campaignId: string | null;
  /** The number of yours that sent it. */
  numberId: string;
  /** Your own reference, as you gave it with the message. */
  clientRef: string | null;
  /** When it happened (ISO 8601). */
  at: string;
}

export interface MessageReadEvent {
  /** The event's id; repeats of the same event keep it. */
  id: string;
  type: "message.read";
  /** When it happened (ISO 8601). */
  created: string;
  /** false for an event of the free trial (the shared free-trial number) or a test; true for a real one. */
  livemode: boolean;
  data: MessageReadData;
}

export interface MessageFailedData {
  messageId: string;
  conversationId: string | null;
  /** The recipient's phone. */
  to: string | null;
  /** The campaign it belongs to. */
  campaignId: string | null;
  /** The number of yours that sent it. */
  numberId: string;
  /** Your own reference, as you gave it with the message. */
  clientRef: string | null;
  /** When it happened (ISO 8601). */
  at: string;
  error: {
    code: string | null;
    message: string | null;
  };
}

export interface MessageFailedEvent {
  /** The event's id; repeats of the same event keep it. */
  id: string;
  type: "message.failed";
  /** When it happened (ISO 8601). */
  created: string;
  /** false for an event of the free trial (the shared free-trial number) or a test; true for a real one. */
  livemode: boolean;
  data: MessageFailedData;
}

export interface ConversationOpenedData {
  conversationId: string;
  numberId: string;
  contactId: string;
  /** The team member who reopened it; null when the person wrote first. */
  by: string | null;
}

export interface ConversationOpenedEvent {
  /** The event's id; repeats of the same event keep it. */
  id: string;
  type: "conversation.opened";
  /** When it happened (ISO 8601). */
  created: string;
  /** false for an event of the free trial (the shared free-trial number) or a test; true for a real one. */
  livemode: boolean;
  data: ConversationOpenedData;
}

export interface ConversationClosedData {
  conversationId: string;
  numberId: string;
  contactId: string;
  /** The team member who closed it; null for the API or automatic closing. */
  by: string | null;
}

export interface ConversationClosedEvent {
  /** The event's id; repeats of the same event keep it. */
  id: string;
  type: "conversation.closed";
  /** When it happened (ISO 8601). */
  created: string;
  /** false for an event of the free trial (the shared free-trial number) or a test; true for a real one. */
  livemode: boolean;
  data: ConversationClosedData;
}

export interface ContactOptedOutData {
  contactId: string;
  phone: string | null;
  /** console, api, keyword (the person wrote a stop or start word), whatsapp (the person chose it in WhatsApp), opt_in_link or import. */
  source: string;
  /** Scheduled marketing messages cancelled by the opt-out. */
  cancelledMessageIds?: Array<string>;
  /** The opt-in link used, when the person joined by one. */
  linkId?: string;
}

export interface ContactOptedOutEvent {
  /** The event's id; repeats of the same event keep it. */
  id: string;
  type: "contact.opted_out";
  /** When it happened (ISO 8601). */
  created: string;
  /** false for an event of the free trial (the shared free-trial number) or a test; true for a real one. */
  livemode: boolean;
  data: ContactOptedOutData;
}

export interface ContactOptedInData {
  contactId: string;
  phone: string | null;
  /** console, api, keyword (the person wrote a stop or start word), whatsapp (the person chose it in WhatsApp), opt_in_link or import. */
  source: string;
  /** Scheduled marketing messages cancelled by the opt-out. */
  cancelledMessageIds?: Array<string>;
  /** The opt-in link used, when the person joined by one. */
  linkId?: string;
}

export interface ContactOptedInEvent {
  /** The event's id; repeats of the same event keep it. */
  id: string;
  type: "contact.opted_in";
  /** When it happened (ISO 8601). */
  created: string;
  /** false for an event of the free trial (the shared free-trial number) or a test; true for a real one. */
  livemode: boolean;
  data: ContactOptedInData;
}

export interface ContactErasedData {
  /** The contact whose data was erased. Erase your own copy of this person too. */
  contactId: string;
}

export interface ContactErasedEvent {
  /** The event's id; repeats of the same event keep it. */
  id: string;
  type: "contact.erased";
  /** When it happened (ISO 8601). */
  created: string;
  /** false for an event of the free trial (the shared free-trial number) or a test; true for a real one. */
  livemode: boolean;
  data: ContactErasedData;
}

export interface ContactBlockLiftedData {
  contactId: string;
  phone: string | null;
  /** console or api: where your team lifted “Do not message”. */
  source: string;
  /** What the person agreed to now. unknown: they may be written to, but they must agree again before marketing. */
  consent: "granted" | "unknown";
}

export interface ContactBlockLiftedEvent {
  /** The event's id; repeats of the same event keep it. */
  id: string;
  type: "contact.block_lifted";
  /** When it happened (ISO 8601). */
  created: string;
  /** false for an event of the free trial (the shared free-trial number) or a test; true for a real one. */
  livemode: boolean;
  data: ContactBlockLiftedData;
}

export interface TemplateStatusChangedData {
  templateId: string;
  name: string;
  language: string;
  status: string;
  previousStatus: string;
  category: string;
  quality: string | null;
  reason: string | null;
}

export interface TemplateStatusChangedEvent {
  /** The event's id; repeats of the same event keep it. */
  id: string;
  type: "template.status_changed";
  /** When it happened (ISO 8601). */
  created: string;
  /** false for an event of the free trial (the shared free-trial number) or a test; true for a real one. */
  livemode: boolean;
  data: TemplateStatusChangedData;
}

export interface CampaignFinishedData {
  campaignId: string;
  name: string;
  totals: Record<string, number>;
  costMicros: number;
}

export interface CampaignFinishedEvent {
  /** The event's id; repeats of the same event keep it. */
  id: string;
  type: "campaign.finished";
  /** When it happened (ISO 8601). */
  created: string;
  /** false for an event of the free trial (the shared free-trial number) or a test; true for a real one. */
  livemode: boolean;
  data: CampaignFinishedData;
}

export interface NumberStatusChangedData {
  numberId: string;
  phone: string;
  /** The number's state now: connected, disconnected, deregistered, paused or another Meta state. */
  status: string;
  /** Meta's event, or for a display name name_approved, name_declined or another Meta state of the name. */
  event?: string | null;
  /** The display name asked for, on a name decision. */
  name?: string | null;
}

export interface NumberStatusChangedEvent {
  /** The event's id; repeats of the same event keep it. */
  id: string;
  type: "number.status_changed";
  /** When it happened (ISO 8601). */
  created: string;
  /** false for an event of the free trial (the shared free-trial number) or a test; true for a real one. */
  livemode: boolean;
  data: NumberStatusChangedData;
}

export interface NumberQualityChangedData {
  numberId: string;
  phone: string;
  quality: string | null;
  /** The rating before. */
  previous?: string | null;
  messagingLimit: string | null;
  /** Meta's event. */
  event?: string | null;
}

export interface NumberQualityChangedEvent {
  /** The event's id; repeats of the same event keep it. */
  id: string;
  type: "number.quality_changed";
  /** When it happened (ISO 8601). */
  created: string;
  /** false for an event of the free trial (the shared free-trial number) or a test; true for a real one. */
  livemode: boolean;
  data: NumberQualityChangedData;
}

export interface WalletLowBalanceData {
  balanceMicros: number;
  thresholdMicros: number;
  currency: string;
}

export interface WalletLowBalanceEvent {
  /** The event's id; repeats of the same event keep it. */
  id: string;
  type: "wallet.low_balance";
  /** When it happened (ISO 8601). */
  created: string;
  /** false for an event of the free trial (the shared free-trial number) or a test; true for a real one. */
  livemode: boolean;
  data: WalletLowBalanceData;
}

export interface WalletTopUpReceivedData {
  paymentId: string;
  amountMicros: number;
  currency: string;
  automatic: boolean;
}

export interface WalletTopUpReceivedEvent {
  /** The event's id; repeats of the same event keep it. */
  id: string;
  type: "wallet.top_up_received";
  /** When it happened (ISO 8601). */
  created: string;
  /** false for an event of the free trial (the shared free-trial number) or a test; true for a real one. */
  livemode: boolean;
  data: WalletTopUpReceivedData;
}

export interface EndpointVerificationData {
  /** Answer 200 with this value as the body, or as { "challenge": ... }. */
  challenge: string;
}

export interface EndpointVerificationEvent {
  /** The event's id; repeats of the same event keep it. */
  id: string;
  type: "endpoint.verification";
  /** When it happened (ISO 8601). */
  created: string;
  /** false for an event of the free trial (the shared free-trial number) or a test; true for a real one. */
  livemode: boolean;
  data: EndpointVerificationData;
}

export interface WebhookTestData {
  /** A test sent from the Toutye app; nothing happened. */
  message: string;
}

export interface WebhookTestEvent {
  /** The event's id; repeats of the same event keep it. */
  id: string;
  type: "webhook.test";
  /** When it happened (ISO 8601). */
  created: string;
  /** false for an event of the free trial (the shared free-trial number) or a test; true for a real one. */
  livemode: boolean;
  data: WebhookTestData;
}

/** The JSON body Toutye POSTs to your webhook address. */
export type WebhookEvent = (MessageReceivedEvent | MessageSentEvent | MessageDeliveredEvent | MessageReadEvent | MessageFailedEvent | ConversationOpenedEvent | ConversationClosedEvent | ContactOptedOutEvent | ContactOptedInEvent | ContactErasedEvent | ContactBlockLiftedEvent | TemplateStatusChangedEvent | CampaignFinishedEvent | NumberStatusChangedEvent | NumberQualityChangedEvent | WalletLowBalanceEvent | WalletTopUpReceivedEvent | EndpointVerificationEvent | WebhookTestEvent);
