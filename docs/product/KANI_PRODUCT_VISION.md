# Kani Product Vision

**Status:** Draft 1.0  
**Product direction:** Global companion platform, Kurdish-first launch  
**Date:** 2026-12-08

## 1. Vision

Kani is a personalized, voice-first AI companion that helps people reflect, learn, organize everyday life, and feel understood through natural conversation.

Kani is designed as a global platform with a Kurdish-first product experience. Sorani is the first language in which we aim to deliver exceptional quality, rather than treating Kurdish as a translation added after an English product is built.

**Positioning:** Your Kurdish companion for everyday life.

Kani is an AI product. It must be transparent about being AI and should support, not replace, real-world relationships and appropriate professional support.

## 2. Product principles

1. **Conversation before interface.** Text and voice should feel coherent, responsive, and natural.
2. **Memory with user control.** Remember useful context, explain what is remembered, and make it easy to inspect, edit, and delete.
3. **A consistent character.** The companion has a recognizable identity and communication style without pretending to be human.
4. **Language quality is a product feature.** Sorani writing, dialect handling, spelling, mixed-language input, and speech quality require dedicated evaluation.
5. **Useful, not clingy.** Check-ins and reminders should be user-controlled, respectful, and easy to disable.
6. **Privacy by design.** Collect only what is needed; protect conversation and voice data; define retention clearly.
7. **Reliable before impressive.** Latency, availability, safety, and predictable behavior matter more than a large feature count.
8. **Distinctive cultural identity.** Use Kurdish landscapes, storytelling, language, and design as inspiration without reducing Kurdish culture to stereotypes.

## 3. Primary user value

Kani should help a user:
- Have a natural conversation in Sorani or another supported language.
- Return to an ongoing conversation without repeating important context.
- Remember goals, plans, preferences, and personal notes under their control.
- Reflect through journaling and check-ins.
- Turn a conversation into a useful plan or next step.
- Enjoy a character and world that make the experience memorable.

## 4. Product pillars

### A. Companion and personality
- Versioned character profiles: identity, voice, style, interests, boundaries, and behavioral examples.
- Tone adaptation based on context while preserving character consistency.
- Respectful disagreement and uncertainty rather than automatic agreement.
- Clear AI identity and transparent capability boundaries.

### B. Voice-first interaction
- Natural turn-taking, interruption handling, and recovery from network/audio failures.
- Consistent text and voice context.
- Native iOS and Android support as well as web.
- Sorani speech recognition and synthesis evaluated with native speakers.
- Observable latency from user speech completion to first audible response.

### C. Long-term memory
- Separate recent conversation context from durable user memories.
- Semantic retrieval with relevance thresholds and source provenance.
- Deduplication, contradiction handling, recency, and confidence.
- Explicit user controls to inspect, correct, and delete memories.
- Sensitive information excluded by default unless the user explicitly requests otherwise and the product's privacy policy permits it.

### D. Living world and embodiment
- Build on the existing Zagros-inspired valley and companion character.
- Connect listening, speaking, thinking, and idle states to animation.
- Add environmental progression only when it reinforces user value.
- Keep performance and accessibility in mind; provide a lightweight experience on lower-end devices.

### E. Everyday utility
- Goals, plans, lists, journaling, check-ins, and weekly reflection.
- Convert conversational intent into structured actions with confirmation when ambiguous.
- Make all notifications opt-in and configurable.
- Keep users in control of task creation and completion.

### F. Kurdish language and cultural quality
- Native-speaker review for Sorani content and UX.
- Support right-to-left layout and mixed Kurdish/English text.
- Build a test corpus covering dialect, spelling variation, code-switching, colloquial phrasing, and speech conditions.
- Add other languages only with a quality bar and clear localization ownership.

## 5. Intended audience and age policy

The current application onboarding is described in code as an 18+ experience. Preserve that restriction for the initial product unless a separately designed, reviewed, and validated age-appropriate product is approved. Do not market the current experience as suitable for children.

## 6. What Kani should not become

- A generic wrapper around one model provider.
- A system that claims human feelings, consciousness, or exclusive relationships.
- A product that encourages emotional dependence or isolates users from people.
- A surveillance or covert recording product.
- A feature-heavy application whose core conversation quality is weak.
- A copy of another company's character, story, assets, or proprietary interface.

## 7. North-star product outcome

Users choose to return because conversations are useful, natural, culturally fluent, and context-aware—not because the product pressures them to engage.

## 8. Success measures

- First-audio latency and end-to-end voice turn latency.
- Voice interruption and recovery success.
- Memory precision, recall, freshness, and user correction rate.
- Character consistency and instruction-following scores.
- Sorani language quality measured by native-speaker evaluation.
- Onboarding completion and time to first meaningful conversation.
- Crash-free sessions and service availability.
- User-reported usefulness and satisfaction.
- Day 1 / Day 7 / Day 30 retention, interpreted alongside user value and notification opt-outs.
- AI cost per active user and cost per successful voice minute.

## 9. Strategic differentiation

Tolan is a useful benchmark for character-led voice interaction, memory, onboarding, and embodiment. Kani should learn from public product and engineering lessons, but differentiate through:
- Best-in-class Kurdish-first conversational experience.
- A culturally grounded original character and world.
- Transparent, user-controlled memory.
- Practical daily usefulness.
- A modular global platform that can support additional languages responsibly.

## 10. Product decision

Build the underlying platform for global expansion, but focus the first high-quality launch on Kurdish-speaking users. Depth in one language is a stronger foundation than shallow support for many languages.
