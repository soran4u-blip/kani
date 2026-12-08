# Kani Master Roadmap

**Status:** Proposed roadmap  
**Date:** 2026-12-08  
**Strategy:** Global platform, Kurdish-first quality and launch

## Guiding rule

Work in small, reviewable milestones. Each milestone must have acceptance criteria, tests, a documented result, and a commit pushed to GitHub before the next milestone begins. Do not merge risky changes directly to main without review.

## Phase 0 — Baseline and product foundation

**Goal:** Establish what works today and create a reliable development and release process.

Deliverables:
- Product vision and differentiation.
- Technical audit and runtime validation.
- Reproducible local setup and environment documentation.
- Baseline typecheck/build/test results.
- Production security, privacy, backup, and observability checklist.
- Prioritized implementation backlog.

Exit criteria:
- Developers can install, configure, run, and test the monorepo.
- Current capabilities and known limitations are documented.
- No critical unknown remains around data persistence, authentication, or deployment.

## Phase 1 — Conversation intelligence foundation

**Goal:** Make Kani consistently useful, context-aware, and recognizably itself.

Workstreams:
1. Shared context assembly for text and voice.
2. Versioned character/persona definitions.
3. Memory extraction and recall evaluation.
4. Semantic retrieval prototype using PostgreSQL/pgvector if justified.
5. Memory consolidation and contradiction policy.
6. Structured action extraction with confirmation for ambiguous intent.
7. Model routing by task and quality/cost/latency requirements.
8. Sorani evaluation dataset and native-speaker review.

Exit criteria:
- Text and voice use the same character and memory policy.
- Memory retrieval meets an agreed precision/recall target on an internal test set.
- Character regression tests pass.
- Sorani quality is reviewed and scored by native speakers.
- User can inspect, correct, and delete memories.

## Phase 2 — Real-time voice experience

**Goal:** Make voice a first-class experience on web, iOS, and Android.

Workstreams:
1. Map existing web live voice and native voice flows.
2. Define a provider-neutral voice session contract.
3. Build native audio capture/playback and session lifecycle.
4. Implement turn detection, interruption, reconnect, and recovery.
5. Synchronize text transcript, audio, and persisted conversation turns.
6. Apply shared context assembly and memory.
7. Add latency and reliability instrumentation.
8. Evaluate Sorani STT/TTS with native speakers.

Exit criteria:
- Real-device voice tests pass on supported iOS and Android devices.
- Text and voice produce consistent memory/context behavior.
- Interrupted and failed sessions recover without corrupting history.
- Latency and reliability targets are defined from measured baseline and met.

## Phase 3 — Character and living world

**Goal:** Make Kani's character and world feel expressive, coherent, and performant.

Workstreams:
1. Character state machine: idle, listening, thinking, speaking, celebrating, resting.
2. Audio-linked animation and mouth movement where feasible.
3. Character gestures and expression library.
4. Environmental day/night and seasonal changes.
5. Original story chapters and optional world progression.
6. Asset loading, frame-rate, memory, and accessibility optimization.

Exit criteria:
- Character state reliably reflects conversation state.
- Animation does not block core interaction.
- Performance targets pass on agreed device tiers.
- World progression is optional and does not pressure engagement.

## Phase 4 — Everyday companion capabilities

**Goal:** Improve practical value beyond conversation.

Workstreams:
1. Goals and plans with clear user intent.
2. Journal and reflection experience.
3. Contextual, opt-in check-ins.
4. Weekly summaries with transparent sources.
5. Learning and exploration experiences.
6. User-configurable reminders and quiet periods.
7. Multimodal inputs where they add clear value.

Exit criteria:
- Structured actions are accurate and reversible.
- Notifications are opt-in and easy to disable.
- Summaries distinguish remembered facts from model-generated interpretations.
- Users understand and control what is stored.

## Phase 5 — Production readiness and launch

**Goal:** Operate a safe, reliable, cost-aware product.

Workstreams:
1. Security and privacy review.
2. Data retention and deletion verification.
3. Backup/restore and incident response.
4. Rate limits, abuse prevention, and provider fallbacks.
5. Monitoring, alerting, and support workflows.
6. Load and device compatibility tests.
7. Store listing, onboarding, support content, and launch readiness.
8. Controlled beta and feedback loop.

Exit criteria:
- No unresolved critical security/privacy issues.
- Restore drill completed.
- Production SLOs and alert ownership documented.
- AI usage costs are measurable and bounded.
- Controlled beta quality gates pass.

## Cross-phase workstreams

### Kurdish-first quality
Maintain a native-speaker review process for Sorani language, speech, cultural nuance, and RTL usability.

### Safety and trust
Preserve transparent AI identity, user control, age-appropriate product boundaries, privacy, and non-manipulative engagement.

### Product analytics
Measure usefulness, quality, reliability, retention, and cost. Avoid treating raw engagement time as the sole success measure.

### Engineering discipline
- No unapproved framework rewrite.
- No secrets in source control.
- Tests accompany behavior changes.
- Migrations are reviewed and reversible where possible.
- Each milestone is committed and pushed.
- Production changes require explicit deployment authorization.

## Initial execution order

1. Complete repository/runtime validation.
2. Verify security and persistence baseline.
3. Trace normal chat and live voice end-to-end.
4. Define the shared context contract.
5. Build a memory evaluation set.
6. Improve memory retrieval with measurable tests.
7. Implement native voice parity.
8. Improve character embodiment based on voice state.
