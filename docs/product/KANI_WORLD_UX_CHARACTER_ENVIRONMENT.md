# Kani World Experience: UX, Character & Environment Direction

**Status:** Product/design specification — first milestone  
**Scope:** Mobile-first companion experience, character identity and animation, 3D environment, interaction design  
**Constraint:** Evolve the existing Expo + React Native + Three.js / React Three Fiber implementation. No stack rewrite and no replacement of the current world without evidence.

## 1. Product experience goal

Kani should feel like entering a small, welcoming place where a recognizable companion lives. The world is the home screen and the character is the primary interface. Chat, voice, memories and daily tools should feel like different ways of spending time in the same place.

The experience should be emotionally warm without pretending the AI is human, demanding attention, or encouraging exclusive dependence. It should be useful, calm, culturally grounded and respectful of the user's time.

## 2. Existing implementation baseline

The current code already provides a substantial foundation:

- `WorldScreen` renders a persistent full-bleed 3D valley behind the interface.
- `Valley` hosts the React Three Fiber canvas, camera gestures and a 2D fallback.
- `ValleyScene` composes mountains, a river, trees, a house/tea-house, seasonal and time-of-day lighting, ambient particles, memory objects and decorations.
- `MountainSpirit` implements Hawrê as a procedural multi-part 3D character with a head, body, arms, eyes, brows, mouth, blink/gaze behavior, mood poses, voice-level response and accessories.
- The world already supports seasonal palettes, dawn/day/dusk/night, Newroz theming, soundscape, interactive props, unlockable decorations, memory objects and a style drawer.
- Chat and talk modes reuse the world stage and adjust the camera framing.
- A simple 2D companion fallback exists for devices where 3D rendering fails.

This means the next phase is refinement and coherent art direction, not a ground-up rebuild.

## 3. Experience principles

1. **Character first:** Hawrê should be the visual and emotional anchor. Every major screen should preserve a clear sense of the companion's presence where appropriate.
2. **One world, multiple modes:** World, text chat and voice conversation should feel like camera and interface states of one experience, not disconnected screens.
3. **Calm hierarchy:** One primary action at a time. Secondary tools should be discoverable without covering the scene in cards and buttons.
4. **Meaningful animation:** Motion should communicate attention, listening, speaking, thinking and delight. Avoid constant noisy motion.
5. **Cultural authenticity:** Draw from the Zagros landscape and Kurdish material culture with specificity and restraint. Avoid generic fantasy assets or superficial cultural decoration.
6. **Progress without pressure:** Personalization and world changes should be delightful optional rewards, never guilt loops or streak pressure.
7. **Responsive by design:** Support narrow phones, tablets and desktop web; preserve readable Sorani RTL layouts and accessible touch targets.
8. **Performance is part of visual quality:** Keep a graceful 2D/low-power fallback, reduced-motion option, bounded particle counts and adaptive rendering quality.

## 4. UX/UI direction

### 4.1 Home / world mode

The world should remain the home surface. The first viewport should communicate three things immediately: where the user is, who the companion is, and how to talk.

Recommended hierarchy:
- **World stage:** dominant, unobstructed view of Hawrê and the environment.
- **Compact identity/status:** companion name and a short contextual line; do not permanently spend a large header on metadata.
- **Primary action:** one prominent talk/voice action, with text chat as a clear alternative.
- **Secondary actions:** notebook/memories, journal, plans and customization grouped in a compact tray or sheet.
- **Daily content:** one concise optional moment or activity, collapsible and never competing with the primary interaction.
- **Contextual controls:** environment sound, camera reset and settings appear only when relevant.

The current screen has a large number of overlays, popovers, daily quest content, story actions, a style drawer, and multiple dock actions. Audit these for duplication and visual competition. Prefer progressive disclosure and bottom sheets over multiple floating cards.

### 4.2 Conversation mode

- Keep Hawrê visible above or beside the conversation surface.
- Treat the message area as a clean, readable sheet that can expand without obscuring the character completely.
- Make voice and text modes feel like sibling modes, with a clear transition between them.
- Use character animation to show listening/speaking/thinking; do not rely on repeated textual status messages.
- Keep message actions quiet and contextual.
- Respect keyboard safe areas, dynamic text size, RTL, and narrow screens.

### 4.3 Navigation and settings

- Reduce top-level navigation to a small number of predictable destinations.
- Put secondary tools in a consistent, well-labelled sheet or menu.
- Separate character appearance from world/environment customization so each has a clear mental model.
- Make selected, locked and unavailable states understandable without relying on color alone.
- Provide reduced motion, sound controls and a low-power graphics option.

## 5. Character direction: Hawrê

### 5.1 Preserve the recognizable foundation

The existing soft mountain-spring spirit, leaf sprout, warm core, expressive face and gentle palette are recognizable. Keep these as the identity anchors while improving silhouette, material quality, facial readability and animation polish.

Do not replace the character with a generic humanoid, alien, or copied competitor design.

### 5.2 Character art requirements

- Create a consistent front, three-quarter and side silhouette.
- Establish a restrained material palette: soft organic surface, subtle moss/stone detail, warm luminous core and small botanical accents.
- Ensure eyes, mouth and brows remain legible at actual phone sizes.
- Make accessories feel designed for Hawrê and culturally/contextually coherent; avoid cluttering the silhouette.
- Keep the 2D fallback visually consistent with the 3D model.
- Use a documented scale, pivot and neutral pose so animation and camera framing remain predictable.

### 5.3 Animation system

Define named animation states with transitions and priorities:

| State | Visual intent | Behavior |
|---|---|---|
| Idle | Present, calm, aware | Breathing, occasional blink, subtle gaze shift |
| Notice | Acknowledges user input | Brief eye contact, small head/ear response |
| Listening | Attentive | Slight head tilt, stable gaze, restrained core glow |
| Thinking | Processing | Small gaze shift, gentle pose change; avoid long looping confusion |
| Speaking | Conversational | Mouth motion driven by voice amplitude where available, subtle gestures |
| Delight | Positive response | Brief bounce or gesture, then return to idle |
| Resting | Environment is quiet | Slower breathing and softer glow; never imply the user must return |

Transitions should be interruptible. Speaking must stop promptly when audio stops. Avoid animation loops that continue at high intensity when the app is backgrounded or the character is off-screen.

## 6. Environment direction: the Zagros valley

### 6.1 Art direction

Build a coherent, stylized environment inspired by the Zagros rather than a generic game valley. The valley should feel handcrafted, quiet and inhabited.

Core visual layers:
- **Far distance:** layered mountain silhouettes with atmospheric depth and a distinctive ridge line.
- **Midground:** tea house, small settlement details, trees and paths that create a sense of scale.
- **Foreground:** grass, rocks, wildflowers, riverbank and a clear place for Hawrê to stand.
- **Water:** a recognizable stream/river with restrained motion and readable reflections/highlights.
- **Life:** occasional birds, butterflies, fireflies, drifting leaves or snow, chosen by season and time.
- **Warmth:** windows, lanterns and a small tea/campfire gathering point at dusk/night.

Use culturally grounded details as environmental storytelling, not as a checklist of symbols. The tea house should feel like a meaningful place in the world, not just a decorative mesh.

### 6.2 World behavior

- Time-of-day and seasons should change lighting, sky, ambient sound and selected environmental details coherently.
- Environmental motion should be slow and low amplitude by default.
- Interactive objects should have clear affordances and a small, satisfying response.
- Memory objects should be discoverable without turning the landscape into a crowded dashboard.
- User-placed props should respect composition and not obscure Hawrê or important landmarks.
- Camera orbit/zoom should be optional and bounded; provide an obvious reset and a stable default composition.

### 6.3 World expansion

Prioritize polishing the current valley before adding multiple locations. Once its art direction, performance and interaction model are strong, additional places can be considered as meaningful destinations with a reason to exist.

## 7. Implementation roadmap

### Milestone A — UX and visual audit
- Capture the current world, chat and talk layouts at phone, tablet and desktop breakpoints.
- Inventory every overlay, button, card, drawer and navigation path.
- Identify overlapping controls, unclear labels, RTL issues, small touch targets and areas where UI blocks the character.
- Agree on a visual direction board and target screen compositions before major code changes.

**Acceptance:** a reviewed screen map, overlay inventory, and prioritized UX issue list.

### Milestone B — UX hierarchy and responsive layout
- Refactor the world HUD into clear primary, secondary and contextual layers.
- Consolidate secondary actions into a consistent sheet.
- Improve chat/talk transitions and conversation sheet sizing.
- Validate Sorani RTL, keyboard behavior, safe areas and responsive layouts.

**Acceptance:** the main world, chat and talk flows have one clear primary action and no competing persistent panels.

### Milestone C — Hawrê character polish
- Define character silhouette, proportions, materials and expression sheet.
- Improve facial readability and consistent 2D fallback.
- Implement a small animation state machine with smooth, interruptible transitions.
- Tune mouth motion and voice-level response, including silence and interruption cases.

**Acceptance:** Hawrê is recognizable at phone size and communicates all core interaction states without relying on text labels.

### Milestone D — Valley art and atmosphere
- Improve mountain layering, ground composition, river, vegetation and settlement details.
- Add restrained environmental motion and audio layers.
- Tune lighting and palettes across all seasons and times.
- Improve camera framing and low-power fallback.

**Acceptance:** the valley reads as one coherent place across devices and lighting states, with stable performance and no major UI obstruction.

### Milestone E — Interaction and world life
- Make key props and locations discoverable with subtle affordances.
- Add contextual companion reactions to meaningful world interactions.
- Refine memory object presentation and optional world personalization.
- Add accessibility settings for motion, sound and graphics quality.

**Acceptance:** world interactions feel intentional, optional and consistent; no progression mechanic pressures the user.

## 8. Quality gates

Every milestone should be checked on:
- iOS/Android phone sizes and web desktop.
- Sorani RTL and English LTR.
- Small and large text settings.
- 3D enabled, 3D unavailable and reduced-motion modes.
- Keyboard open/closed and voice permission denied/granted.
- Low-end device performance, battery/thermal behavior and background/foreground transitions.

No milestone is considered complete based only on source review. Record actual device/browser checks separately from code review.

## 9. Out of scope for this phase

- Replacing Expo, React Native, Three.js or React Three Fiber.
- Rebuilding the API or memory architecture.
- Adding multiple worlds before the existing valley is polished.
- Copying Tolan's character, assets, visual identity or narrative.
- Adding monetization or pressure-based engagement mechanics.

## 10. Immediate next step

Start with Milestone A: inspect the complete current UI and scene implementation, produce annotated target compositions for the world/chat/talk modes, and then implement the highest-impact UX hierarchy changes in a small reviewable pull request. Character and environment visual changes should follow an agreed art direction so they reinforce one coherent experience.
