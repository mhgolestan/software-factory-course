# Research: does Knock fit Cadence for in-app notifications?

Issue: mhgolestan/software-factory-course#2. Facts and blockers only; no decision. Sources fetched 2026-12-24.

Cadence context (from this repo): React Router v7 SSR app; one SQLite file via Drizzle (`docs/adr/0006-one-sqlite-file-through-drizzle.md`); cookie session with `userId` (`app/lib/session.ts`).

## 1. Free tier limits
Source: https://knock.app/pricing (the plan is called "Free", not "Developer", on the current page).
- Price $0/month, no credit card required.
- Messages sent: up to 10,000/month. A message is "a single message delivered to a single user on a single channel".
- Guide recipients (in-app banners/popups/announcements): up to 500/month. Agent credits: up to 500.
- Unlimited stored profiles, workflows, in-app guides, delivery channels, team members, environments.
- Log retention: 30 days. In-app feed retention: unlimited. Feed API, pre-built components and bring-your-own components: yes.
- "Remove Knock branding": No on Free (Yes on Starter, $250/month).
- Not found on the page: what happens when the 10,000 messages are exceeded on Free (hard stop vs overage).

## 2. React in-app feed and bell/unread count
Sources: https://docs.knock.app/in-app-ui/react/overview, https://docs.knock.app/in-app-ui/react/sdk/components/notification-icon-button
- Package `@knocklabs/react` (plus `@knocklabs/client`).
- Components: `NotificationFeedPopover`, `NotificationFeed`, `NotificationIconButton`.
- `NotificationIconButton` renders a bell with a badge; prop `badgeCountType` is `unseen` | `unread` | `all`; `onClick` toggles the popover.
- Provider: `<KnockProvider apiKey={PUBLIC_KEY} user={{ id }} userToken={token}>` (security doc).
- SSR / React Router v7: NOT confirmed. The React overview, component page and Next.js quick start pages fetched contain no SSR, hydration or React Router guidance. Needs a spike (client-only render of the bell is the likely shape, but this is not stated by Knock).

## 3. Triggering workflows from server code
Sources: https://docs.knock.app/send-notifications/triggering-workflows/api, https://github.com/knocklabs/knock-node (README)
- Node SDK: `new Knock({ apiKey: process.env.KNOCK_API_KEY })`, then `client.workflows.trigger('workflow-key', { recipients: ['user-id'], data: {...} })`. Runs fine in a loader/action (server-only secret key).
- Trigger fields: `key`, `recipients` (required), `actor`, `data`, `cancellation_key`, `tenant`, `settings`.
- Up to 1000 recipients per trigger; no bulk trigger endpoint; `data` up to 10MB.
- Optional `Idempotency-Key` header, honoured for 24 hours.
- SDK retries 2x on connection errors, 408, 409, 429, >=500. SDK needs Node 20 LTS+.
- Workflows themselves (steps, in-app feed channel, templates) are defined in the Knock dashboard (or CLI), not in the Cadence repo.
- The trigger is a network call to Knock, so it is not part of a SQLite/Drizzle transaction.

## 4. Recipients / identities
Sources: https://docs.knock.app/concepts/users, trigger API doc above
- A user is required to have only `id` (your system's unique id); `email`, `name`, `avatar`, `phone_number`, `timezone` optional; arbitrary `properties` are deep-merged.
- A user can be identified inline: pass a full recipient object (`{ id, name, email }`) in `recipients` or `actor`; Knock guarantees identification before the workflow runs.
- Users are persisted in Knock; Knock states all notified users are persisted (no ephemeral option documented).
- Cadence's user id (SQLite row id) can be used directly as the Knock `id`; no Cadence schema change is required by Knock's docs.

## 5. User-scoped feed auth
Source: https://docs.knock.app/in-app-ui/security-and-authentication
- Enhanced security mode is OFF by default. With it off, the public key alone can act as any user. Knock says to enable it before going live.
- With it on, client requests need a signed user token: RS256 JWT with `sub` = user id (required), `iat`/`exp` recommended, signed by a private signing key created in the dashboard (shown once; convention env var `KNOCK_SIGNING_KEY`).
- Node helper: `signUserToken(userId, { signingKey, expiresInSeconds })` from `@knocklabs/node/lib/tokenSigner` (default expiry 3600s). The token is generated locally, no network call. Newer README says the SDK signs with `jose` (ESM-only; CJS needs an extra step).
- Docs say to pass the token to the client via a serialized property or cookie, e.g. from a loader.
- Optional `grants` claim limits which endpoints a token may call.
- Environments: docs suggest keeping enhanced security off in a separate development environment.

## 6. Conflicts with Cadence's stack
- SQLite/Drizzle: no conflict found. Knock stores its own feed/user state remotely; Cadence need not store notifications locally. Consequence: notification data lives outside the single SQLite file, and ADR 0006's "one data store" no longer covers everything.
- Session-based dev users: Knock needs a stable user id plus a server-signed token per session; Cadence's `userId` in the session cookie can supply both. The DevUI panel (switching users) means the token must be re-signed on each user switch; not a Knock constraint, an implementation note.
- Runtime: needs outbound network to Knock from the server, and the browser connects to Knock directly (public key) for the feed; not verified whether this works offline/in tests.
- Tests: Cadence tests run via `npm run test`; Knock offers `sandbox_mode` in trigger `settings` (messages generated, not delivered). No documented local emulator was found.
- Vendor: external account, API keys (secret, public, signing) and dashboard-managed workflows to be provisioned.

## Blockers / open items
1. SSR behaviour of `@knocklabs/react` under React Router v7 is not documented in the pages read; unverified.
2. Free-tier overage behaviour past 10,000 messages is not stated on the pricing page.
3. Knock branding cannot be removed on Free.
4. Enhanced security mode (signed tokens) is off by default and must be set up for any non-dev use.
