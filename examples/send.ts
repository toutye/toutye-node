// Send a real WhatsApp text and wait until it is delivered.
//
//   TOUTYE_API_KEY=... TOUTYE_TO=+2250700000000 node examples/send.ts
//
// Optional: TOUTYE_BASE_URL (https://api.staging.toutye.com for staging), TOUTYE_FROM (the id of
// your number that sends; by default your first connected number), TOUTYE_TEXT.
// Needs Node 22.18+ (type stripping) and `npm run build` first.
import Toutye, { ToutyeError } from "toutye";

const toutye = new Toutye({ baseUrl: process.env.TOUTYE_BASE_URL });
const to = process.env.TOUTYE_TO;
if (!to) throw new Error("Set TOUTYE_TO to the recipient's phone, like +2250700000000.");

let from = process.env.TOUTYE_FROM;
if (!from) {
  const { data } = await toutye.numbers.list();
  from = data.find((n) => n.status === "connected" && !n.paused)?.id;
  if (!from) throw new Error("No connected number on this account.");
}

try {
  const sent = await toutye.messages.send({ from, to, type: "text", text: { body: process.env.TOUTYE_TEXT ?? "Hello from Toutye" } });
  console.log(`sent ${sent.id}: ${sent.status}`);
  let status = sent.status;
  for (let i = 0; i < 60 && !["delivered", "read", "failed", "cancelled"].includes(status); i++) {
    await new Promise((r) => setTimeout(r, 2000));
    const m = await toutye.messages.get(sent.id);
    if (m.status !== status) console.log(`${m.id}: ${m.status}${m.error ? ` (${m.error.code}: ${m.error.message})` : ""}`);
    status = m.status;
  }
  console.log(`final ${sent.id}: ${status}`);
} catch (e) {
  if (e instanceof ToutyeError) console.error(`${e.name} ${e.status} ${e.code}: ${e.message}`);
  throw e;
}
