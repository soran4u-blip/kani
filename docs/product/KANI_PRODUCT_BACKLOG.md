# Kani Product and Engineering Backlog

**Status:** Initial backlog; tasks require refinement after runtime validation  
**Date:** 2026-12-08

Priority definitions:
- **P0:** Required to establish safe, reproducible development and production baseline.
- **P1:** Core companion intelligence and voice quality.
- **P2:** Differentiation, usability, and expansion.
- **P3:** Later opportunities after evidence of user value.

## Epic 0 — Baseline and delivery process

| ID | Priority | Task | Acceptance criteria |
|---|---|---|---|
| KAN-001 | P0 | Verify local setup and Node/npm versions | Clean install documented using lockfile |
| KAN-002 | P0 | Run typecheck, build, and existing tests | Results recorded; failures triaged |
| KAN-003 | P0 | Validate Prisma schema and migrations | Disposable DB migration succeeds |
| KAN-004 | P0 | Trace authentication and user data isolation | Tests prove cross-user access is blocked |
| KAN-005 | P0 | Verify production persistence and backup | PostgreSQL and restore procedure verified |
| KAN-006 | P0 | Review secrets, admin access, WebSocket auth, and rate limits | Security findings and owners recorded |
| KAN-007 | P0 | Document development and deployment environments | Reproducible setup guide |

## Epic 1 — Shared conversation intelligence

| ID | Priority | Task | Acceptance criteria |
|---|---|---|---|
| KAN-101 | P1 | Map text conversation request lifecycle | Sequence and current prompt/context sources documented |
| KAN-102 | P1 | Map live voice request lifecycle | Audio, transcript, persistence, and failure paths documented |
| KAN-103 | P1 | Define shared context assembly contract | Text and voice consume same typed context model |
| KAN-104 | P1 | Add versioned character specifications | Character prompts and behavior examples versioned |
| KAN-105 | P1 | Add character regression evaluations | Stable test set catches personality drift |
| KAN-106 | P1 | Add task-based model routing | Routing decisions measurable and configurable |

## Epic 2 — Memory quality

| ID | Priority | Task | Acceptance criteria |
|---|---|---|---|
| KAN-201 | P1 | Create memory quality benchmark | Human-reviewed Sorani and English test cases |
| KAN-202 | P1 | Measure current extraction and recall | Precision, recall, duplicates, and false-memory rates recorded |
| KAN-203 | P1 | Define memory metadata and provenance | Every memory has clear source and lifecycle |
| KAN-204 | P1 | Prototype semantic retrieval | Benchmark comparison against current retrieval |
| KAN-205 | P1 | Evaluate PostgreSQL pgvector | Decision based on quality, operational cost, and complexity |
| KAN-206 | P1 | Implement contradiction and stale-memory handling | Conflicts are not silently overwritten |
| KAN-207 | P1 | Verify deletion across derived data | Deletion tests include embeddings, summaries, and caches |
| KAN-208 | P2 | Add memory explanation and correction UX | Users can understand and correct recalled context |

## Epic 3 — Voice experience

| ID | Priority | Task | Acceptance criteria |
|---|---|---|---|
| KAN-301 | P1 | Document web and native voice paths | Platform capability matrix completed |
| KAN-302 | P1 | Define provider-neutral voice session interface | Lifecycle and event contract documented |
| KAN-303 | P1 | Implement native real-time audio path | Real-device voice works on supported iOS/Android |
| KAN-304 | P1 | Add interruption and turn-taking handling | Barge-in and turn-boundary tests pass |
| KAN-305 | P1 | Add reconnect and permission recovery | Recoverable failures produce clear UX |
| KAN-306 | P1 | Unify voice and text memory/context | Same user context and character behavior |
| KAN-307 | P1 | Instrument voice latency and errors | First-audio and end-to-end metrics available |
| KAN-308 | P1 | Evaluate Sorani STT/TTS | Native-speaker benchmark and review complete |

## Epic 4 — Character and world

| ID | Priority | Task | Acceptance criteria |
|---|---|---|---|
| KAN-401 | P2 | Define character animation state machine | Audio/session state maps predictably to animation |
| KAN-402 | P2 | Synchronize speaking animation with audio | No persistent desynchronization in device tests |
| KAN-403 | P2 | Profile 3D performance | Frame rate and memory targets defined and met |
| KAN-404 | P2 | Add optional environment progression | Progression is user-friendly and non-coercive |
| KAN-405 | P2 | Add character expression regression tests | Core states and transitions verified |

## Epic 5 — Everyday utility

| ID | Priority | Task | Acceptance criteria |
|---|---|---|---|
| KAN-501 | P2 | Improve goal and plan intent extraction | False action creation reduced on benchmark |
| KAN-502 | P2 | Add confirmation for ambiguous actions | No silent creation for uncertain intent |
| KAN-503 | P2 | Improve journal and reflection summaries | Sources and generated interpretations distinguished |
| KAN-504 | P2 | Add configurable check-in controls | User can opt in/out and set frequency |
| KAN-505 | P2 | Add weekly reflection quality tests | Summary accuracy and usefulness evaluated |

## Epic 6 — Operations and launch

| ID | Priority | Task | Acceptance criteria |
|---|---|---|---|
| KAN-601 | P0 | Add privacy-preserving service metrics | No raw user content in operational telemetry |
| KAN-602 | P1 | Track provider cost and fallback rates | Cost per active user and voice minute visible |
| KAN-603 | P1 | Define retention and deletion policy | Data lifecycle documented and tested |
| KAN-604 | P1 | Add service health and alerting | Actionable alerts for critical failures |
| KAN-605 | P1 | Complete restore and incident-response drill | Evidence and runbook recorded |
| KAN-606 | P2 | Prepare controlled beta feedback loop | Feedback can be categorized and prioritized |

## First sprint proposal

The first engineering sprint should not change user-facing behavior until the baseline is known.

1. KAN-001 — environment and install verification.
2. KAN-002 — typecheck, build, and tests.
3. KAN-003 — database migration validation.
4. KAN-004 — authentication and user-isolation review.
5. KAN-101 — text conversation lifecycle map.
6. KAN-102 — live voice lifecycle map.

Sprint exit: a verified baseline and concrete technical design for the shared conversation context layer.
