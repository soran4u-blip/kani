# Kani Technical Audit

**Status:** Initial repository review; runtime validation pending  
**Reviewed branch:** main  
**Reviewed commit:** 388186dcfa80d90f60d9c77fba3f497e12f5b1f0  
**Date:** 2026-12-08

## 1. Executive summary

Kani has a useful end-to-end MVP foundation: an Expo/React Native client, TypeScript/Express API, Prisma/PostgreSQL data layer, Next.js administration app, shared TypeScript package, AI provider gateway, memory extraction, plan extraction, character/valley experience, and a Gemini Live voice path.

The immediate priority is not a rewrite. It is to validate the running system, close gaps between text and voice paths, improve memory retrieval, and establish measurable quality gates.

**Important limitation:** This review was performed against repository files via GitHub. A local clone was not available in the review environment, so dependencies were not installed and tests, builds, migrations, and device behavior were not executed. All runtime claims must be verified in a developer environment before implementation decisions are finalized.

## 2. Stack observed

- Monorepo using npm workspaces.
- Node.js engine requirement: >=20.
- Mobile: Expo SDK 53, React Native 0.79, React 19.
- API: Node.js, Express, TypeScript.
- Persistence: Prisma and PostgreSQL, with in-memory development fallback.
- Admin: Next.js application.
- AI: provider-independent gateway with OpenAI, Anthropic, Gemini, OpenAI-compatible, and mock provider options.
- Voice: provider configuration includes Gemini and OpenAI-compatible paths; live voice code connects to Gemini Live.
- 3D: Three.js and React Three Fiber.

Do not upgrade frameworks or replace the stack as part of this audit without a separately justified decision.

## 3. Existing product capabilities observed in source

- Sorani-first language handling and English support.
- Character catalog and personality/onboarding flow.
- Companion naming and voice preferences.
- 3D valley and animated companion.
- Text chat and image attachment support.
- Memory extraction into categories such as preference, life event, goal, pattern, and note.
- User-visible memory notebook controls.
- Plan/goal/list extraction from user messages.
- Journal, daily check-ins, progress, and story-related features.
- Admin dashboard and safety-reporting surfaces.
- Live voice WebSocket integration using Gemini Live.

These are code-level observations, not a claim that every feature has been validated in production.

## 4. Priority findings

### P0 — Verify environment, persistence, and release safety

1. Confirm production uses PostgreSQL and never silently relies on ephemeral in-memory storage.
2. Verify production secrets and provider configuration in deployment.
3. Review authentication, authorization, admin access, rate limits, and WebSocket authorization.
4. Confirm user data isolation across all conversation, memory, journal, and plan endpoints.
5. Verify backup and restore procedures.
6. Run the full existing typecheck, build, and test/check suite and record results.

The configuration contains explicit production checks for placeholder JWT and admin secrets. Preserve and test these protections.

### P1 — Unify conversation context and memory

1. Inspect the full normal-chat request path and live voice request path.
2. Introduce one shared context assembly contract for both modalities.
3. Separate recent conversation history from durable memory.
4. Add semantic memory retrieval only after defining memory schema, privacy, indexing, and evaluation requirements.
5. Ensure live voice and text use consistent character instructions and user-controlled memories.
6. Preserve provenance and allow users to inspect, edit, and delete stored memories.
7. Handle contradictions and stale facts explicitly rather than silently overwriting user context.

The current memory extractor uses an LLM to identify durable facts, limits new items, filters sensitive categories by default, and attempts normalized duplicate detection. The plan extractor identifies task/goal/list actions. These are useful foundations.

### P1 — Voice experience and platform parity

The mobile live voice hook currently has a platform guard that returns false unless running on web. The API live voice module connects to Gemini Live and persists transcribed user and assistant text after turns.

This creates a clear investigation item: document the current native mobile voice path, then decide whether to implement a native real-time transport or a reliable native audio bridge. Do not assume the web implementation can simply be reused unchanged on iOS/Android.

Required engineering work:
- Measure time to first audio and full-turn latency.
- Handle interruption, barge-in, reconnect, permission denial, and audio route changes.
- Prevent duplicate or partial turn persistence.
- Verify transcript/audio alignment and conversation ordering.
- Apply identical context and memory policy across text and voice.
- Add provider failure fallback and graceful user-facing errors.
- Test on real iOS and Android devices.

### P1 — Sorani quality evaluation

Create a versioned evaluation dataset reviewed by native Sorani speakers. Include:
- Formal and colloquial Sorani.
- Spelling and dialect variation.
- RTL layout and punctuation.
- Kurdish/English code-switching.
- Ambiguous names and transliteration.
- Voice input with varied speaking pace and background noise.
- Naturalness and pronunciation of generated speech.

Do not select speech or language models based only on English benchmarks.

### P2 — Character system

Move toward versioned character specifications containing:
- Stable identity and background.
- Communication style and example responses.
- Allowed tone adaptation.
- Boundaries and prohibited behavior.
- Voice configuration.
- Animation state mapping.
- Regression test scenarios.

Character consistency should be evaluated independently from general answer quality.

### P2 — Embodiment and 3D performance

The existing valley and character are a differentiator. Improve them after the conversation and voice baseline is measured:
- Map listening/speaking/thinking states to animation.
- Synchronize mouth/gesture behavior to audio where technically practical.
- Profile frame rate, memory, startup, and asset loading on representative devices.
- Provide graceful fallback on unsupported or lower-performance devices.

### P2 — Observability and operations

Add privacy-preserving operational metrics:
- API and provider latency.
- First audio byte / first audio playback.
- WebSocket disconnect and reconnect rates.
- Model/provider errors and fallback rates.
- Memory retrieval hit rate and user correction/deletion rate.
- Token and audio usage/cost.
- Crash-free sessions.

Do not log raw conversation content, credentials, or voice recordings in ordinary application logs.

## 5. Architecture direction

Retain the current monorepo and provider-independent gateway.

Recommended logical services:
1. Conversation Orchestrator.
2. Context Assembly.
3. Character/Persona Registry.
4. Memory Extraction and Retrieval.
5. Plan/Journal Action Extraction.
6. Model Router.
7. Voice Session Gateway.
8. Safety and Policy Layer.
9. Evaluation and Observability.

These are logical boundaries; they do not require immediate microservices. Prefer modular code inside the existing API until scale demonstrates a need to split deployment units.

## 6. Suggested memory evolution

A staged approach:
1. Baseline current extraction and recall with tests.
2. Add explicit memory metadata: source, created/updated timestamps, confidence, category, status, and user correction history as appropriate.
3. Evaluate PostgreSQL pgvector for semantic retrieval before introducing another database.
4. Retrieve only relevant memories using relevance thresholds and recency.
5. Add consolidation for duplicates, stale facts, and contradictions.
6. Keep all user-facing memory controls intact.
7. Add deletion tests covering primary records, embeddings, derived summaries, and caches.

Do not store sensitive data by default. Define retention and deletion semantics before adding new storage.

## 7. Validation checklist

Not yet executed in this review:
- [ ] npm install using the lockfile and supported Node version.
- [ ] Root npm run typecheck.
- [ ] Root npm run build.
- [ ] Existing automated tests/checks.
- [ ] Prisma schema validation and migration status against a disposable database.
- [ ] API startup with mock provider.
- [ ] API startup with production-like PostgreSQL configuration.
- [ ] Signup/login and user data isolation tests.
- [ ] Text conversation end-to-end test.
- [ ] Memory extraction, recall, edit, and delete tests.
- [ ] Plan extraction and completion tests.
- [ ] Web voice end-to-end test.
- [ ] Native iOS and Android voice tests.
- [ ] Admin authorization tests.
- [ ] Backup/restore drill.

## 8. Audit conclusion

Kani should evolve through measured improvements, not a technology rewrite. First establish a reproducible baseline; then unify context and voice, improve memory retrieval, and validate Sorani quality. The 3D world should evolve in parallel only where it improves the core companion experience.
