import { type ClientOptions, Core } from "./core";
import { Account, Campaigns, Contacts, Conversations, Events, Files, Messages, Numbers, Pricing, Templates, Wallet, WebhookEndpoints } from "./resources";
import { webhooks } from "./webhooks";

/**
 * The Toutye API client.
 *
 * ```ts
 * import Toutye from "toutye";
 * const toutye = new Toutye({ apiKey: process.env.TOUTYE_API_KEY });
 * await toutye.messages.send({ to: "+2250700000000", type: "text", text: { body: "Hello" } });
 * ```
 */
export class Toutye {
  /** Check webhook deliveries: `Toutye.webhooks.verify(rawBody, headers, secret)`. */
  static readonly webhooks = webhooks;

  readonly messages: Messages;
  readonly contacts: Contacts;
  readonly conversations: Conversations;
  readonly templates: Templates;
  readonly campaigns: Campaigns;
  readonly files: Files;
  readonly account: Account;
  readonly numbers: Numbers;
  readonly wallet: Wallet;
  readonly pricing: Pricing;
  readonly webhookEndpoints: WebhookEndpoints;
  readonly events: Events;
  /** The same helper as the static one. */
  readonly webhooks = webhooks;

  private readonly core: Core;

  constructor(options: ClientOptions = {}) {
    this.core = new Core(options);
    this.messages = new Messages(this.core);
    this.contacts = new Contacts(this.core);
    this.conversations = new Conversations(this.core);
    this.templates = new Templates(this.core);
    this.campaigns = new Campaigns(this.core);
    this.files = new Files(this.core);
    this.account = new Account(this.core);
    this.numbers = new Numbers(this.core);
    this.wallet = new Wallet(this.core);
    this.pricing = new Pricing(this.core);
    this.webhookEndpoints = new WebhookEndpoints(this.core);
    this.events = new Events(this.core);
  }

  get baseUrl(): string {
    return this.core.baseUrl;
  }
}

export default Toutye;
export type { ClientOptions, RequestOptions } from "./core";
export * from "./errors";
export type * from "./params";
export type * from "./types";
export { webhooks, verify as verifyWebhook } from "./webhooks";
export type { WebhookHeaders } from "./webhooks";
export { VERSION } from "./version";
