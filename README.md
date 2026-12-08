# Kurdish AI Companion (هاوڕێی کوردی)

Sorani-first AI companion monorepo combining the **Kurdish AI Companion Business & MVP Blueprint** with a companion-app UX (Conversational Reading → Character Match → Paywall → Check-in Ask → Character World → Chat → Visible Memory Notebook).

## Monorepo Structure

- `packages/shared`: Shared TypeScript types, 3 original Kurdish characters (**Zîlan / زیلان**, **Şêrko / شێرکۆ**, **Nergîz / نەرگیز**), onboarding reading questions, and Sorani (`ckb`, RTL) + English (`en`, LTR) UI strings.
- `apps/api`: Node.js / TypeScript modular monolith (Express, Zod, JWT, Prisma PostgreSQL schema, provider-independent AI gateway for OpenAI, Anthropic, Gemini, or mock fallback).
- `apps/mobile`: Expo / React Native app (iOS, Android, Web) with Sorani RTL primary UI and live English toggle.
- `apps/admin`: Next.js administration dashboard for KPIs, character catalog, and safety reports.

## Quick Start

1. Copy `.env.example` to `.env` and optionally set `AI_PROVIDER` (`openai`, `anthropic`, `gemini`, `openai-compatible`, or `mock`) and `AI_API_KEY`.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Build shared package:
   ```bash
   npm run build:shared
   ```
4. Start the backend API (`http://localhost:4000`):
   ```bash
   npm run dev:api
   ```
5. Start the Expo mobile app:
   ```bash
   npm run dev:mobile
   ```
6. Start the Next.js admin dashboard (`http://localhost:3001`):
   ```bash
   npm run dev:admin
   ```

## Android development build

The 3D valley uses native GL, so test it in a development build rather than Expo Go (the Play Store's Expo Go only runs the newest Expo SDK).

Needs Android Studio (SDK and an emulator, or a phone with USB debugging on) and JDK 17 or 21. Keep the API running (`npm run dev:api`), then:

```bash
npm run android
```

`apps/mobile/scripts/android.mjs` finds the SDK, picks JDK 17/21 if `JAVA_HOME` is unset, boots the first emulator when no device is connected (set `AVD=<name>` to choose), forwards the API port with `adb reverse`, and runs `expo run:android`. Extra arguments pass through, for example `npm run android -- --port 8082` to keep the web preview on 8081. The first build downloads the NDK and Gradle and takes several minutes; `apps/mobile/android/` is generated and not committed.

On a phone over Wi-Fi (no USB), the app uses the computer's address from Metro for the API, so allow ports 8081 and 4000 through the Windows firewall on private networks. After the first install, `npm run start --workspace=apps/mobile` is enough to reload JavaScript changes.

## Dependency versions

The admin and mobile apps share one copy of React. Root `package.json` `overrides` pin `react`, `react-dom` (19.0.0) and `react-native` (0.79.6, the version Expo SDK 53 expects) for the whole workspace. If two versions get installed, npm nests the mobile app's copies and Expo's CLI can no longer find `expo`, so `npm run dev:mobile` fails. When upgrading Expo, run `npx expo install --check` in `apps/mobile` and update these pins with it.

## Character and 3D valley

The companion is **Hawrê / هاوڕێ**, a small mountain spirit of moss and stone. Its name, story and greeting live in one place, `COMPANION` in `packages/shared/src/characters.ts`; the id `hawre` is stored in the database, and the old id `tolan` is still accepted from older clients. Migration `20261207160000_rename_companion` moves existing data to the new id.

The home screen is a 3D valley drawn with React Three Fiber (`three`, `@react-three/fiber`, `expo-gl`), in `apps/mobile/src/components/valley/`:

- `MountainSpirit.tsx`: the character, built from simple shapes, with idle, speaking, listening and celebrate moods and blinking.
- `ValleyScene.tsx`: mountains, stream, house, tea house, trees, Newroz fires, stars at night, and a camera that fits portrait screens.
- `Valley.tsx`: the canvas, drag to turn the valley, and a 2D fallback when 3D fails.
- `r3f.ts` / `r3f.web.ts`: the native (expo-gl) and web builds of React Three Fiber.

What the valley shows comes from `packages/shared/src/valley.ts`: the season and time of day follow the device clock (northern hemisphere), Newroz runs 18 to 24 March, and active memories grow into objects (goals become trees, life events stones, preferences flowers, other notes lanterns). Tapping an object shows the memory behind it.

## Onboarding

After sign-up (name, 18+ and AI consent), new users go through:

1. **Reading:** the character asks 5 questions in chat bubbles (`READING_QUESTIONS` in `packages/shared/src/onboarding.ts`). Users can step back with Back, and switch language mid-way.
2. **Match:** the answers pick one of four readings (`READING_ARCHETYPES`): Heart-to-Heart, Goal-Setter, Calm-Seeker or Explorer. Ties go to the answer to the first question. Some answers also become the first entries in the Memory Notebook. `POST /api/onboarding/reading` scores the answers on the server and saves them; redoing the reading replaces its notebook entries.
3. **Name:** keep "Hawrê" or give the companion a name of your own (`companionName`, up to 24 characters). The greeting, replies, screen text and check-ins all use it.
4. **Voice:** pick Warm, Bright or Deep (`VOICE_OPTIONS`) and hear a sample.
5. **Paywall:** Free and Premium plans (`PLANS`). Payments aren't connected, so Premium shows "Coming soon" and everyone continues free.
6. **Check-in ask:** Yes asks the phone for notification permission and turns on daily check-ins at 20:00.

Finishing sets `onboardingCompleted`. A user who leaves partway returns to the step they reached. The chosen reading is added to the character's instructions, so replies match what the user asked for.

## Storage

The API stores everything in PostgreSQL through Prisma. In development, if `DATABASE_URL` is empty or the database can't be reached, it falls back to in-memory storage and logs a warning; that data is lost on restart. In production (`NODE_ENV=production`) it refuses to start instead, unless `ALLOW_MEMORY_STORAGE=true`. `GET /health` shows which one is in use (`"storage": "postgres"` or `"memory"`).

In production the API also refuses to start while `JWT_SECRET` or `ADMIN_API_KEY` still has a placeholder value, because those values are public in this repository. The server listens on every network interface (so phones and hosting platforms can reach it); while `ADMIN_API_KEY` is the default `dev-admin-key`, the admin API only answers requests from the computer it runs on.

To use PostgreSQL:
1. Install and start PostgreSQL, and create the database named in `DATABASE_URL`.
2. Create the tables (first time, and after every schema change):
   ```bash
   npm run db:generate
   npm run db:migrate -- --name init
   ```
3. Start the API. It adds the character catalog itself; `npm run db:seed` does the same by hand.

## Memory

After each user message the API asks the AI, in parallel with the reply, whether the message reveals a lasting fact about the user (a preference, life event, goal, habit or note). New facts are saved to the user's Memory Notebook, skipping duplicates and sensitive details, and the most relevant ones are given to the character with every reply (see below). Users can edit, delete or pause memories in the app. With `AI_PROVIDER=mock` a small keyword rule stands in for the AI.

Each message makes two AI calls, so free tiers with per-minute limits (such as OpenRouter's free models) run out twice as fast. `AI_MEMORY_MODEL` can point memory extraction at a different model.

Memory recall picks, for each message, the notebook entries that share words with the conversation (Sorani letter variants and common endings are folded) plus the newest few, up to 20, instead of only the newest 20. Once a day, when the user opens the valley, a background "tidy" writes a short profile of the user from all active memories (`profileSummary`), which also goes into the companion's instructions. Both need a real AI provider; the tidy is skipped with the mock. `npx tsx src/modules/memory/recall.check.ts` in `apps/api` checks recall.

## Companion features

All in `packages/shared/src/companion.ts` (shared text and rules), `apps/api/src/modules/companion/` and `apps/api/src/modules/voice/`.

- **Daily line and activity:** `GET /api/companion/today?day=YYYY-MM-DD` returns a thought for the day and a small activity, written by the AI once per day and kept (`DailyMoment`); without AI it picks from `DAILY_FALLBACKS`. Opening the valley also counts as a visit for the day.
- **Journal:** "Save to journal" in the chat asks the AI to write a 2 to 4 sentence note about the conversation (`POST /api/companion/journal`); the Journal screen lists them.
- **Earned decorations:** no shop. The valley gains a bench, kite, well, swing, bunting and beehive as the user writes journal entries, visits on more days, shares goals and builds up memories (`DECORATION_RULES`). Tapping one says how it was earned; the valley shows what comes next.
- **Check-ins (the companion messages first):** local notifications scheduled on the phone (`expo-notifications`), no push server. Each time the app opens, the next 3 days are scheduled with text that asks after a recent goal or life event, or offers the day's activity. The time is set in Name & voice settings (or Off). Not available on web.
- **Settings:** "Name & voice" in the valley changes the name, voice, spoken replies and check-in time.
- **3D everywhere:** `SpiritView` shows the 3D spirit on the reading, match, name, voice, check-in and chat screens, falling back to the 2D avatar.

## Voice

Hold the microphone button in the chat to talk; release to transcribe. The words appear for checking before they are sent. With the speaker button on, replies are read aloud and the spirit animates while speaking.

Speech goes through a provider in `apps/api/src/modules/voice/providers.ts`, chosen with `VOICE_PROVIDER`:

- `none` (default): hold-to-talk is off; replies are spoken with the phone's own voice (`expo-speech`), using the chosen voice's pitch and rate. Few phones have a Sorani voice, so Sorani may sound poor.
- `mock`: any recording becomes a fixed sentence, to test the flow without a key.
- `openai`: `gpt-4o-transcribe` for speech to text and `gpt-4o-mini-tts` for replies (`VOICE_API_KEY`, or `AI_API_KEY` when `AI_PROVIDER=openai`). There is no Sorani language code, so Sorani recordings are sent with a short Sorani prompt to steer the spelling. Check the quality with `npx tsx src/modules/voice/voice.check.ts` (run in `apps/api`): it speaks a Sorani and an English sentence, transcribes them back and prints both.

To add Google, ElevenLabs or a Kurdish speech model, implement `VoiceProvider` (transcribe and speak) and add it to `voiceProvider()`.

New native modules (`expo-audio`, `expo-speech`, `expo-notifications`) need a new development build: run `npm run android` again after pulling these changes.
