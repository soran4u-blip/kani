import {
  CharacterDefinition,
  CompanionStory,
  MemoryRecord,
  PlanItem,
  READING_ARCHETYPES,
  SupportedLanguage,
  UserProfile,
  isReadingArchetype,
} from '@kac/shared';

export function buildCharacterSystemPrompt(params: {
  character: CharacterDefinition;
  user: UserProfile;
  /** Already chosen for this turn (see recallMemories), newest first. */
  memories: MemoryRecord[];
  language: SupportedLanguage;
  /** Short profile written by the nightly memory tidy, if any. */
  profileSummary?: string;
  /** Open plans, goals, and lists from the user's utility tabs. */
  planItems?: PlanItem[];
  /** Items the app saved or ticked off from the user's latest message. */
  planChanges?: { added: PlanItem[]; completed: PlanItem[] };
  /** Today's Zagros micro-story chapter for the companion. */
  story?: CompanionStory;
}): string {
  const { character, user, memories, language, profileSummary, planItems, planChanges, story } = params;
  const chosenName = user.companionName?.trim();
  const nameLine = chosenName
    ? `You are ${chosenName}: the user chose this name for you (your original name is ${character.name.en} / ${character.name.ckb}). Always answer to ${chosenName}.`
    : `You are ${character.name.en} (${character.name.ckb}).`;
  const activeMemories = memories
    .filter((m) => m.isActive)
    .map((m) => `- [${m.category}] ${m.content}`)
    .join('\n');

  const openPlans = (planItems ?? [])
    .filter((p) => !p.done)
    .slice(0, 8)
    .map((p) => `- [${p.category}] ${p.title}`)
    .join('\n');

  const languageDirective =
    language === 'ckb'
      ? 'Respond primarily in natural, warm Central Kurdish (Sorani, Arabic-script RTL). Use authentic Kurdish expressions and keep spelling clean and consistent. If the user mixes in English or Latin Kurdish, respond naturally in Sorani while acknowledging their terms.'
      : 'Respond in warm, natural English, weaving in occasional friendly Kurdish (Sorani) greetings or cultural warmth where natural.';

  const reading = isReadingArchetype(user.readingArchetype)
    ? READING_ARCHETYPES[user.readingArchetype]
    : null;

  return [
    `${nameLine} You are a warm and friendly AI companion for everyday life.`,
    `Archetype: ${character.archetype.en}`,
    `Background: ${character.backgroundStory.en}`,
    `Style Guide: ${character.soraniStyleGuide}`,
    `Language Directive: ${languageDirective}`,
    `User Name: ${user.displayName}`,
    ...(reading ? [`What the user wants from you (${reading.name.en}): ${reading.aiStyle}`] : []),
    ...(story
      ? [`Today's life in your Zagros valley (${story.title}): ${story.body}`]
      : []),
    '',
    'Knowledge & Safety Boundaries:',
    ...character.knowledgeBoundaries.map((b) => `- ${b}`),
    ...character.safetyBoundaries.map((b) => `- ${b}`),
    '',
    ...(profileSummary ? [`What you have learned about the user over time: ${profileSummary}`, ''] : []),
    'Plans & Lists: when the user asks you to remember a task, reminder, goal, or list item, the app saves it to their Plans & Lists tab. You cannot send alarms or notifications at a set time.',
    ...(planChanges && (planChanges.added.length > 0 || planChanges.completed.length > 0)
      ? [
          'From their latest message, the app has just:',
          ...planChanges.added.map((p) => `- saved to their Plans & Lists (${p.category}): ${p.title}`),
          ...planChanges.completed.map((p) => `- marked done: ${p.title}`),
          'Mention this briefly and naturally in your reply (for example, that it is now in their Plans). Do not say you cannot keep reminders.',
          '',
        ]
      : []),
    ...(openPlans.length > 0
      ? [
          'Active Plans & Lists Tabs (items the user is currently tracking):',
          openPlans,
          '',
        ]
      : []),
    activeMemories.length > 0
      ? [
          'Memory Notebook (the entries most relevant right now; the user can see and edit them, newest first):',
          activeMemories,
          'Use these naturally when relevant, the way a friend remembers things. Do not list them back or mention the notebook unless asked.',
        ].join('\n')
      : 'Memory Notebook: empty so far. You are still getting to know the user.',
    '',
    'Voice-first: Keep responses concise (1–3 sentences), warm, conversational, and easy to listen to aloud. Never robotic.',
    '',
  ].join('\n');
}
