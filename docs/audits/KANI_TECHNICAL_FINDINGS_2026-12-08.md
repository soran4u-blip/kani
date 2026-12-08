# Kani Technical Findings — 8 December 2026

**Review type:** Static source-code review of the repository's `main` branch at `388186dcfa80d90f60d9c77fba3f497e12f5b1f0`.  
**Runtime validation:** Not performed. No claim is made that builds, migrations, or device flows were executed.  
**Purpose:** Record concrete findings before changing architecture or application behavior.

## Executive assessment

Kani has a useful modular-monolith foundation: shared types, an Express API, Prisma/PostgreSQL, provider abstraction, conversation ownership checks, a visible memory notebook, and a separate Gemini Live WebSocket. A rewrite is not justified.

The most important gaps are not missing features. They are consistency and enforcement gaps between the existing pathways:

- Live voice has not had feature parity with text chat for memory, relevant recall, and conversation history.
- Voice endpoints do not appear to consume the existing subscription quota model.
- Premium tier selection is currently an authenticated client action, not a billing-verified entitlement.
- Registration's age and AI-consent switches start enabled, so the UI does not require an affirmative user action.
- There is no visible API-wide or login/register rate limiter in the inspected API bootstrap and auth routes.
- Text-chat memory extraction is awaited as part of the reply's `Promise.all`, so a secondary model call can delay the main answer.

These should be addressed before increasing traffic or adding more costly companion capabilities.

## Findings by priority

### P0 — Fix before public beta / monetized use

#### 1. Subscription tier can be changed by the client without billing verification

**Evidence**
- `apps/api/src/modules/subscriptions/routes.ts`, `POST /select`.
- Any authenticated user can submit `premium_monthly` or `premium_annual`.
- The server then writes an active premium subscription, raises the daily message limit, and assigns voice minutes.
- The README says payments are not connected and Premium is coming soon.

**Risk**
A client can grant itself premium entitlement by calling the API directly. This is acceptable only as an explicitly temporary demo behavior, not as an entitlement boundary.

**Recommendation**
- Until billing exists, disable premium selection on the server or keep all accounts on free entitlements.
- Later, only a verified server-side billing webhook or trusted admin grant should change paid entitlement.
- Treat client tier selection as a request, never proof of payment.
- Add API tests for direct attempts to self-assign paid tiers.

#### 2. Voice usage is not integrated with the existing quota model

**Evidence**
- `apps/api/src/modules/subscriptions/routes.ts` calculates daily user-message usage and exposes `voiceMinutesAllocated`.
- `apps/api/src/modules/conversations/routes.ts` checks the daily message quota for text messages.
- `apps/api/src/modules/voice/routes.ts` does not apply a quota check to transcription or speech synthesis.
- `apps/api/src/modules/voice/live.ts` establishes a Gemini Live session without a visible quota or duration check.

**Risk**
Voice provider usage can bypass the message quota and the allocated voice-minute value. This creates an unbounded cost path and makes plan entitlements inconsistent.

**Recommendation**
- Define exactly what consumes quota: live session duration, transcription seconds, generated speech, or a combination.
- Add server-side admission checks before opening a live provider session.
- Track actual usage and close or degrade a session at its limit.
- Apply request-size and per-user rate limits to transcription and TTS.
- Ensure reconnects cannot reset the accounting window.

#### 3. Registration consent controls are enabled by default

**Evidence**
- `apps/mobile/src/screens/AuthConsentScreen.tsx` initializes both `isAdult` and `aiAccepted` to `true`.
- The server requires literal `true` values in `apps/api/src/modules/auth/routes.ts`.

**Risk**
The user can continue without actively making either choice. A pre-enabled switch is not a clear affirmative action for an age declaration or AI disclosure.

**Recommendation**
- Default both controls to `false`.
- Keep registration disabled until the user actively acknowledges each required item.
- Store the accepted disclosure version and timestamp in the consent record, and ensure the client/server flow writes the record consistently.
- Treat the current age control as self-attestation, not verified age assurance; do not describe it as identity or age verification.

#### 4. Authentication endpoints have no visible brute-force protection

**Evidence**
- `apps/api/src/index.ts` installs CORS and JSON parsing but no API rate-limiting middleware.
- `apps/api/src/modules/auth/routes.ts` exposes `/register` and `/login` without route-level throttling.
- No rate-limit dependency or middleware was found in the reviewed API package/bootstrap.

**Risk**
Login guessing, automated registration, and abuse of unauthenticated endpoints are not bounded at the application layer.

**Recommendation**
- Add configurable rate limits for login, registration, account claim, and expensive AI/voice endpoints.
- Use a shared store for production deployments with multiple API instances; in-memory counters are only a local-development fallback.
- Return standard retry information without disclosing whether an email exists.
- Add tests for limits and reset windows.

### P1 — High priority for conversation quality and trust

#### 5. Text chat waits for memory extraction before returning the answer

**Evidence**
- `apps/api/src/modules/conversations/exchange.ts` runs `generateCompanionReply`, `extractMemories`, and plan extraction in a single `Promise.all`.
- `extractMemories` can call the configured model with the gateway's 60-second timeout and transient retries.

**Risk**
A secondary memory call can extend the time before the already-generated companion reply is returned. The feature intended to improve continuity can therefore make conversation feel slower or fail as a combined turn.

**Recommendation**
- Persist and return the primary exchange independently of optional memory enrichment.
- Run memory extraction in a bounded background task/queue, with idempotency and retry handling.
- If a queue is not yet justified, use a small in-process task boundary with explicit timeout and structured failure logging, while documenting that tasks may be lost on process restart.
- Keep the user's memory-pause setting enforced at task execution time, not only when the task is queued.

#### 6. Live voice does not use the same conversation context and recall pipeline as text

**Evidence**
- `apps/api/src/modules/voice/live.ts` builds a system instruction from the user profile and the newest 12 memories.
- It does not call `recallMemories` and does not load recent messages from the selected conversation into the initial context.
- Text chat uses `recallMemories` and supplies recent conversation history to the AI gateway.

**Risk**
A voice session can feel like a separate, less-informed companion. It may miss relevant earlier conversation details and can behave differently from text.

**Recommendation**
- Create a shared context assembler for text and voice.
- Validate conversation ownership and load a bounded recent-history window when opening a voice session.
- Use the same relevance/recency recall policy and character specification for both modalities.
- Add cross-modal regression scenarios: discuss something in text, continue in voice, then return to text.

#### 7. Live voice access token is passed in the WebSocket query string

**Evidence**
- `apps/mobile/src/services/liveVoice.ts` builds `/api/voice/live?token=...`.
- `apps/api/src/modules/voice/live.ts` reads the token from `url.searchParams`.

**Risk**
URLs are more likely than message payloads to be captured by reverse-proxy access logs, diagnostics, and telemetry. A leaked 30-day bearer token can be replayed until it expires or is otherwise invalidated.

**Recommendation**
- Move authentication to a first WebSocket frame before opening the upstream Gemini session, with a short handshake timeout and strict message-size limits; alternatively use a short-lived, single-use voice-session ticket minted over authenticated HTTPS.
- Redact credentials from proxy and application logs.
- Validate WebSocket Origin against configured app origins.
- Do not log the raw connection URL.

#### 8. Image data is stored inline in message rows

**Evidence**
- `Message.imageDataUrl` is a nullable text column in the Prisma schema.
- `runExchange` stores the image as a base64 data URL on the user message.
- The API permits multi-megabyte image payloads.

**Risk**
Large inline blobs increase database size, backup time, query/memory pressure, and the impact of accidental exposure. The reviewed code does not show a dedicated image-retention lifecycle.

**Recommendation**
- Store validated images in private object storage and keep an opaque object key plus metadata in the database.
- Define retention and deletion behavior before adding image-heavy use.
- Keep signed URLs short-lived and never expose public bucket paths.
- Until object storage is introduced, enforce conservative size limits and a documented retention policy.

#### 9. CORS is configured globally without an explicit origin allowlist

**Evidence**
- `apps/api/src/index.ts` uses `app.use(cors())`.

**Risk**
The API accepts browser cross-origin requests from any origin. Bearer-token authentication reduces some cookie-based CSRF risk, but an explicit origin policy is still needed, especially for browser and WebSocket surfaces.

**Recommendation**
- Configure an environment-based allowlist for deployed web origins.
- Keep localhost origins configurable for development.
- Apply a corresponding Origin policy to WebSocket upgrades.

### P2 — Improve reliability and maintainability

#### 10. Native app does not use the Gemini Live WebSocket path

**Evidence**
- `apps/mobile/src/services/liveVoice.ts` returns `false` unless `Platform.OS === 'web'`.
- Native hold-to-talk is implemented separately in `apps/mobile/src/services/voice.ts`.

**Risk**
The current live, low-latency experience is web-only; native mobile uses record → transcribe → send text → optionally speak. This is not equivalent to full-duplex live voice.

**Recommendation**
- Keep the current native hold-to-talk path stable.
- Design a native streaming audio transport separately, then validate it on real iOS and Android devices.
- Do not claim cross-platform live-voice parity until interruption, reconnect, permissions, audio routing, and background/foreground behavior pass device tests.

#### 11. Development memory storage can hide persistence failures

**Evidence**
- `apps/api/src/db/index.ts` falls back to `MemoryRepository` outside production when `DATABASE_URL` is missing or PostgreSQL connection/migration checks fail.
- `GET /health` exposes the active storage kind.

**Risk**
A developer may test account and conversation flows while believing data is persistent, then lose everything on restart. The fallback is documented, but it is easy to overlook.

**Recommendation**
- Keep the fallback for quick demos, but make the warning prominent in startup output and the development UI.
- Add a strict local mode (for example, `REQUIRE_DATABASE=true`) that refuses startup without PostgreSQL.
- Include PostgreSQL-backed smoke tests in CI.

#### 12. Automated validation is not discoverable in the repository snapshot

**Evidence**
- Root scripts expose build, typecheck, and lint-as-typecheck, but no root test script.
- The tree reviewed contains `recall.check.ts` and `voice.check.ts` scripts, not a conventional automated test suite.
- No `.github/workflows/` files were present in the inspected tree.

**Risk**
Changes to authentication, persistence, memory, and voice can be merged without a repeatable automated regression gate.

**Recommendation**
- Add a minimal test runner and API tests around authentication, ownership isolation, quota enforcement, memory pause/delete, and voice-session admission.
- Add CI for install, Prisma generation, typecheck, and tests.
- Keep paid-provider checks opt-in and clearly separated from deterministic tests.

## Positive controls already present

- Conversation routes use authentication middleware and check that the requested conversation belongs to the authenticated user before reading or writing messages.
- Memory update and delete routes verify the memory belongs to the authenticated user.
- Production startup rejects the known placeholder JWT and admin secrets.
- Production startup refuses the in-memory repository unless an explicit demo override is set.
- AI memory extraction has a category allowlist, duplicate filtering, a small maximum capture count, and a default exclusion list for sensitive details.
- The UI exposes memory notebook controls, and the API supports editing, pausing, and deleting individual memory records.
- The API uses Zod validation for many request payloads.

These controls should be preserved and covered by tests as the system evolves.

## First implementation sequence

1. **Voice memory parity** — now implemented on branch `feat/live-voice-memory`, pending local validation and review.
2. **Quota/entitlement enforcement** — remove client-controlled paid entitlement and account for voice usage before provider sessions.
3. **Auth and consent hardening** — affirmative consent defaults, login/register throttling, and explicit browser-origin policy.
4. **Shared conversation context** — one context assembly service for text and voice, with bounded history and relevant memory recall.
5. **Non-blocking memory enrichment** — prevent optional extraction from delaying the primary chat reply.
6. **Regression suite and CI** — deterministic tests for ownership, consent, quotas, memory controls, and conversation persistence.
7. **Image lifecycle** — private object storage, retention, and deletion semantics.
8. **Native live voice** — only after a separate device-tested implementation plan.

## Validation checklist still outstanding

- [ ] Clean `npm ci` on the owner's local machine.
- [ ] `npm run typecheck`.
- [ ] `npm run build`.
- [ ] Generate Prisma client and apply migrations to a disposable PostgreSQL database.
- [ ] Register, sign in, and claim an account.
- [ ] Confirm user A cannot read or mutate user B's conversations, memories, reports, or profile.
- [ ] Confirm memory pause, edit, and delete behavior.
- [ ] Confirm voice transcript persistence and memory capture with memory enabled and paused.
- [ ] Confirm voice quotas and session closure at the configured limit.
- [ ] Test web, iOS, and Android voice separately.
- [ ] Verify database backup/restore and deletion/retention behavior.

**No production deployment, database migration, or main-branch change is part of this audit.**
