// PROTOTYPE (throwaway, never merged): Knock vendor-fit spike. Run: node --env-file=.env scripts/prototype/knock-fit.mjs [workflowKey]
import { Knock, signUserToken } from "@knocklabs/node";
const { KNOCK_SECRET_API_KEY: sk, KNOCK_SIGNING_KEY: sig, VITE_KNOCK_PUBLIC_API_KEY: pk, VITE_KNOCK_FEED_CHANNEL_ID: ch } = process.env;
const wf = process.argv[2] ?? "discussion-reply";
const knock = new Knock({ apiKey: sk });
const log = (k, v) => console.log(k.padEnd(34), typeof v === "string" ? v : JSON.stringify(v));
const feed = async (userId, token) => {
  const r = await fetch(`https://api.knock.app/v1/users/${userId}/feeds/${ch}?page_size=5`, {
    headers: { Authorization: `Bearer ${token ? pk : sk}`, ...(token && { "X-Knock-User-Token": token }) },
  });
  return { status: r.status, body: await r.json().catch(() => null) };
};
const a = "spike-user-a", b = "spike-user-b";
await knock.users.update(a, { name: "Spike A" });
await knock.users.update(b, { name: "Spike B" });
let tokA, tokB;
try { tokA = await signUserToken(a, { signingKey: sig, expiresInSeconds: 600 }); tokB = await signUserToken(b, { signingKey: sig, expiresInSeconds: 600 }); } catch (e) { log("1 SIGNING FAILED", e.message); }
// 1. signed tokens
if (tokA) {
log("1 A feed w/ A token", (await feed(a, tokA)).status);
log("1 B feed w/ B token", (await feed(b, tokB)).status);
log("1 A feed w/ B token (want 401)", (await feed(a, tokB)).status);
}
// 2. trigger
try {
  const run = await knock.workflows.trigger(wf, { recipients: [a], data: { question: "Spike?", reply: "Hello from spike" } });
  log("2 trigger", run);
} catch (e) { log("2 trigger FAILED", `${e.status} ${e.message}`); }
await new Promise((r) => setTimeout(r, 4000));
// 3. headless feed
const fa = await feed(a, tokA);
log("3 A feed", { status: fa.status, meta: fa.body?.meta, first: fa.body?.entries?.[0] && { id: fa.body.entries[0].id, read_at: fa.body.entries[0].read_at, seen_at: fa.body.entries[0].seen_at } });
log("3 B feed (isolated)", { entries: (await feed(b, tokB)).body?.meta });
const id = fa.body?.entries?.[0]?.id;
if (id) {
  const mark = (kind) => fetch(`https://api.knock.app/v1/messages/${id}/${kind}`, { method: "PUT", headers: { Authorization: `Bearer ${pk}`, "X-Knock-User-Token": tokA } }).then((r) => r.status);
  log("3 mark seen", await mark("seen"));
  log("3 mark read", await mark("read"));
  log("3 A feed after", (await feed(a, tokA)).body?.meta);
}
// 4. preferences
try {
  log("4 default pref set", await knock.users.getPreferences(a, "default").catch((e) => `${e.status} ${e.message}`));
  await knock.users.setPreferences(b, "default", { workflows: { [wf]: { channel_types: { in_app_feed: false } } } });
  log("4 B opted out of wf", (await knock.users.getPreferences(b, "default")).workflows);
} catch (e) { log("4 prefs FAILED", `${e.status} ${e.message}`); }
