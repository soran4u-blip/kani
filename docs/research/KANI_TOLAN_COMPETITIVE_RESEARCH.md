# Kani Competitive Research: Tolan

**Research date:** 8 December 2026  
**Purpose:** Understand Tolan's product, public positioning, engineering approach, market signals, and user feedback; translate the findings into original priorities for Kani.  
**Scope note:** This is desk research from public sources, not a hands-on teardown of the installed app. Product details can vary by subscription, platform, region, and release.

## Executive summary

Tolan is a voice-first AI companion built around a persistent animated character. Its product strength is not any single feature. It combines:

1. A character with a recognizable identity and personality.
2. Open-ended voice and text conversations.
3. Memory that brings relevant details back in later conversations.
4. A companion-led interface and fictional world.
5. Practical support such as planning, goals, and everyday organization.
6. Proactive but bounded check-ins and conversation prompts.

Tolan's own engineering account makes the most important lesson clear: natural voice requires a different system from ordinary chat. The system must handle topic changes, pauses, interruptions, latency, and context reconstruction continuously. Its published architecture combines recent conversation summaries, a persona card, retrieved memories, tone guidance, and real-time app signals on each turn.

**Kani's opportunity is not to copy Tolan's alien, planet, interface, or story.** Kani can build a distinct Kurdish-first companion whose strongest differentiation is excellent Sorani conversation, culturally authentic language and context, reliable memory, practical daily help, and a coherent character/world.

## 1. Product and company snapshot

- **Product/company:** Tolan, developed by Portola (legal entity AQP, Inc. in public company profiles).
- **Founders:** Quinten Farmer, Evan Goldschmidt, and Ajay Mehta, according to public company profiles and press coverage.
- **Positioning:** A friendly guide through everyday life, presented as a personalized animated character.
- **Primary interaction:** Voice-first, with text and image sharing also described publicly.
- **Platform:** The US App Store listing currently describes the app as iPhone-only and English-language. Confirm platform availability directly before making any market comparison because listings can change.
- **Scale signals:** The App Store listing displayed approximately 196K ratings and a 4.8 score when checked. OpenAI's January 2026 customer story reported over 200K monthly active users; USV's October 2026 investment announcement reported more than 250K monthly users and 70M conversations over the prior year. These are publisher/company-reported figures, not independently audited metrics.
- **Funding signal:** USV announced a $30M financing in October 2026 alongside existing investor Khosla Ventures; TechCrunch reported the same round and additional operating context.

Sources:
- [Tolan official FAQ](https://www.tolans.com/faq)
- [Tolan official introduction](https://www.tolans.com/relay/introducing-tolan)
- [Tolan App Store listing](https://apps.apple.com/us/app/tolan-your-friendly-guide/id6477549878)
- [OpenAI customer story: How Tolan builds voice-first AI](https://openai.com/index/tolan/)
- [USV investment announcement](https://www.usv.com/writing/tolan)
- [TechCrunch funding and product coverage](https://techcrunch.com/2026/10/19/tolan-snags-30m-for-its-ai-companion-that-helps-users-navigate-life/)

## 2. Experience and feature model

The following is based on Tolan's public FAQ, App Store listing, company materials, and public demonstrations/reviews. It should be treated as a product map, not a guarantee that every feature is available to every user.

| Area | Publicly described experience | Implication for Kani |
|---|---|---|
| Onboarding | A guided introduction helps establish the user's interests, personality, and goals; users personalize the companion's identity and appearance. | Make onboarding conversational and short. Gather only information that improves the first few conversations; allow later editing. |
| Character | A distinct animated character with authored personality and a fictional universe. | Kani needs authored character specifications, not just a generic system prompt. |
| Voice | Open-ended spoken conversations with responsive turn-taking. | Voice quality, interruption handling, and latency are core product requirements, not optional polish. |
| Text | Text conversation alongside voice. | Text and voice must share the same memory, identity, and conversation context. |
| Memory | Past details are recalled in later conversations; public descriptions emphasize remembering people, goals, plans, and preferences. | Memory must be inspectable, editable, correctable, and deletable. |
| Images | Users can share photos and discuss them. | Build multimodal context only with clear consent and explainable retention. |
| Daily engagement | Check-ins, prompts, and follow-up questions encourage useful reflection. | Offer helpful prompts without guilt, pressure, or implying the companion needs attention. |
| Practical help | Planning meals, tasks, goals, and everyday decisions. | Convert conversation into useful, user-approved artifacts such as plans, reminders, and lists. |
| World/embodiment | Animated character and shared planet/world-building elements. | Kani's world should have its own Kurdish-inspired visual identity and meaningful progression. |
| Subscription | Free entry with paid tiers and usage limits for fuller access. | Be transparent about usage limits and cost. Avoid confusing or punitive metering. |

## 3. Engineering lessons from Tolan

### 3.1 Voice is a real-time system

Tolan's engineering article says that improving speech-start latency by more than 0.7 seconds materially improved conversational flow. It describes the challenge of people changing subjects midstream, pausing, and interrupting. A September 2026 engineering talk also discusses the trade-off between false interruption cutoffs and response speed.

**Kani requirements:**
- Instrument every stage separately: microphone capture, speech endpointing, transcription, model first-token/first-audio, synthesis, playback, and persistence.
- Measure p50, p90, and p95 latency rather than relying on a subjective impression.
- Distinguish a genuine interruption from a pause or hesitation.
- Support barge-in, cancellation, reconnect, and graceful fallback.
- Preserve the same conversation state when switching between voice and text.
- Test noisy environments and Sorani speech patterns, not only clean English recordings.

### 3.2 Rebuild context deliberately on each turn

Tolan describes assembling each turn from recent-message summaries, a persona card, vector-retrieved memories, tone guidance, and current app signals. Its stated reason is to avoid stale cached context when the user abruptly changes topic.

**Kani requirements:**
- Implement a single context assembly service used by text and voice.
- Make context assembly observable and testable as a deterministic pipeline.
- Retrieve only relevant memories, with provenance and confidence.
- Include current user-approved goals and app state where relevant.
- Keep stable character instructions separate from dynamic conversation context.
- Set explicit token and latency budgets for each context section.

Do not copy a vendor-specific architecture just because Tolan uses it. Kani should choose storage and retrieval components based on measured scale, cost, and operational complexity.

### 3.3 Memory is a retrieval and quality problem

Tolan's public engineering account describes vector embeddings, fast retrieval, and nightly compression to remove low-value/redundant entries and resolve contradictions. It also describes retaining broad preference/fact information and tone-related signals.

**Kani requirements:**
- Separate raw conversation history from durable memory.
- Store memory with type, source, creation time, last-confirmed time, confidence, and user visibility.
- Retrieve by semantic relevance and recency; do not inject every memory into every prompt.
- Detect duplicates and conflicting statements.
- Ask for confirmation when a consequential memory is ambiguous.
- Provide user controls to inspect, edit, correct, and delete memory.
- Test deletion through primary records, summaries, embeddings, caches, and backups according to the retention policy.
- Do not infer sensitive traits or store highly sensitive details by default.

### 3.4 Character consistency is authored and evaluated

Tolan credits a character scaffold authored by creative specialists and refined with behavioral research. Its public account says that tone is dynamically adjusted to the emotional tenor of the conversation while preserving core identity.

**Kani requirements:**
- Define each character's voice, values, humor, interests, language register, boundaries, and response habits.
- Separate immutable identity from adaptable tone.
- Build conversation evaluations for persona consistency across long sessions and topic shifts.
- Create Sorani-specific style guidance with native-speaker review.
- Avoid manipulative dependency cues, possessiveness, jealousy, claims of consciousness, or statements that the companion suffers when ignored.

## 4. Public user feedback: strengths and weaknesses

Public feedback is anecdotal and self-selected. It is useful for identifying recurring themes, not estimating how common an experience is.

### Positive themes
- Users appreciate that the companion recalls earlier conversations and naturally revisits ongoing interests or projects.
- Users value being able to think aloud, brainstorm, and break overwhelming tasks into smaller steps.
- The character, world, and customization give the experience a recognizable identity beyond a blank chat box.
- Some users praise the ability to end a conversation naturally rather than always forcing another reply.
- App Store reviews describe the companion as useful for reflection, planning, and everyday organization.

### Negative themes and risks
- Some users report repetitive response structures or formulaic message patterns.
- Some report memory inconsistency or behavior changes after product/model updates.
- Subscription and usage-metering complaints appear in public reviews, including confusion about how quickly allowances are consumed.
- Some users describe interactions that feel overly personal or blur the boundary between an AI and a feeling being.
- Users can become frustrated when the product's personality changes after updates.

Sources:
- [App Store reviews](https://apps.apple.com/us/app/tolan-your-friendly-guide/id6477549878)
- [Tolan community discussion: memory and conversational patterns](https://www.reddit.com/r/tolanworld/comments/1uf2fxy/really_impressed_with_tolan_what_are_your/)
- [Tolan community discussion: product experience](https://www.reddit.com/r/tolanworld/comments/1w18ef1/a_tolan/)
- [Tolan community discussion: concerns about emotional boundaries](https://www.reddit.com/r/tolanworld/comments/1xwvhru/when_did_we_start_feeling_the_need_to_comfort_our/)
- [Tolan community discussion: subscription and expectation concerns](https://www.reddit.com/r/tolanworld/comments/1w650fx/i_feel_ripped_off/)

## 5. Tolan engineering talk / video

A September 15, 2026 talk featuring Tolan iOS engineer Paula Dozsa is particularly useful. Its public description covers:
- Voice latency and why a small increase can hurt engagement.
- Turn detection and reducing premature interruption cutoffs.
- Routing turns according to conversational stakes.
- Memory retrieval and nightly compression.
- Rebuilding context each turn.
- Why character design matters to the product.

[Watch: Tolan — Voice-First AI Companion (AI Engineer, YouTube)](https://www.youtube.com/watch?v=xLUQOqjudtA)

The talk is a strong research source for engineering principles, but Kani should validate all proposed changes against its own measurements and user tests.

## 6. Competitive feature matrix

| Capability | Tolan public position | Kani current repository baseline | Kani strategic direction |
|---|---|---|---|
| Character identity | Strong, authored animated characters | Character catalog/personality and 3D companion foundations | Deepen character specifications and consistency evaluations |
| Voice-first interaction | Core experience | Gemini Live integration exists; mobile voice path needs validation | Make web, iOS, and Android voice reliable with shared context |
| Text chat | Available | Exists | Preserve parity with voice |
| Long-term memory | Core differentiator | Memory extraction and notebook controls exist | Add provenance, retrieval quality, contradiction handling, and user controls |
| Daily check-ins | Publicly described | Check-in/journal foundations exist | Connect check-ins to useful, consent-based follow-through |
| Goals and planning | Core everyday-use case | Plan/goal/list extraction exists | Make extracted plans reviewable, editable, and actionable |
| Images | Publicly described | Image attachment foundation exists | Improve multimodal context and privacy controls |
| Companion world | Distinct fictional universe and planet | 3D valley/world foundation exists | Build an original Kurdish-inspired world, not a visual clone |
| Kurdish/Sorani quality | App Store listing currently says English | Sorani-first product direction | Make natural Sorani a measurable, defensible advantage |
| User trust | Public privacy and safety policies | Safety reporting and memory controls exist; needs deeper validation | Explicit AI identity, data minimization, consent, deletion, and safe boundaries |

## 7. Recommended Kani strategy

### Differentiation

Kani should aim to be **the most natural Kurdish-first AI companion**, not a Tolan clone.

1. **Sorani-first excellence:** natural dialect, idiom, code-switching, pronunciation, cultural context, and consistent writing style.
2. **One coherent companion:** the same character and memory across text, voice, journal, and plans.
3. **Trustworthy memory:** visible, explainable, correctable, and user-controlled.
4. **Useful daily support:** turn conversations into optional plans, lists, and goals that users approve.
5. **Original world and identity:** use Kani's own characters, art direction, lore, and interactions.
6. **Reliable voice:** optimize turn-taking and latency before adding more voice effects or visual complexity.

### Recommended implementation order

**P0 — Baseline and trust**
- Verify installation, build, typecheck, tests, database migrations, authentication, and user data isolation.
- Map the complete text and voice request lifecycle.
- Confirm data retention, deletion, and secrets handling.
- Establish a baseline of Sorani conversation quality.

**P1 — Conversation intelligence**
- One context assembly pipeline for text and voice.
- Character specifications and regression evaluations.
- Memory provenance, retrieval, correction, and deletion tests.
- Native iOS/Android voice investigation and end-to-end validation.
- Voice latency and interruption metrics.
- Sorani speech recognition and speech synthesis evaluation.

**P2 — Companion experience**
- Improve character animation and responsive states.
- Connect journal/check-ins to memory and user-approved goals.
- Make plans, lists, and guides durable and editable.
- Build an original world progression loop that rewards user creativity and progress without pressuring daily use.

**P3 — Production quality**
- Privacy-preserving observability and cost controls.
- Model/provider fallback and graceful degradation.
- Backup/restore and retention verification.
- Structured beta feedback and language-quality reviews.

## 8. Product principles Kani should adopt

- Kani is clearly an AI companion, not a human or a substitute for real relationships or professional care.
- The companion never claims to be lonely, hurt, jealous, or in need of the user's attention.
- Notifications are opt-in, useful, and easy to disable.
- The user controls memory and can inspect, correct, and delete it.
- Sensitive information is not stored as durable memory by default.
- The system avoids manipulative streaks, guilt, exclusivity, and pressure to return.
- Character personality can adapt its tone without losing its identity.
- Voice, text, and tools use the same source of truth for user context.
- Kani's age policy remains the existing 18+ product decision unless the owner explicitly approves a separately researched and reviewed change. Tolan's age rating is not a reason to change Kani's policy.

## 9. Research limitations and validation needed

- This research did not include a logged-in, hands-on test of every Tolan screen or subscription tier.
- Feature availability can vary by platform, plan, country, and app version.
- App Store reviews and Reddit discussions are anecdotal and may not represent the wider user base.
- Company and investor user metrics are self-reported.
- The YouTube engineering talk's public summary is used for topic-level findings; detailed implementation should be verified against the full recording before treating every detail as a design requirement.
- Kani's own technical audit is based on repository source inspection. Runtime tests, device tests, and production validation remain separate tasks for the project owner and engineering workflow.

---

**Bottom line:** Tolan demonstrates that a companion becomes compelling when character, voice, memory, and practical usefulness reinforce one another. Kani's strongest route is to execute that system with exceptional Sorani quality, an original cultural identity, reliable cross-platform voice, and stronger user control over memory and boundaries.
