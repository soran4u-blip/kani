import {
  ChatMessage,
  Conversation,
  MemoryRecord,
  PlanItem,
  SupportedLanguage,
  COMPANION,
  UserProfile,
  companionNameFor,
  getCharacterById,
  storyOfDayFor,
} from '@kac/shared';
import { newId, repo } from '../../db/index.js';
import { buildCharacterSystemPrompt } from '../ai/promptBuilder.js';
import { generateCompanionReply, ImageAttachment } from '../ai/gateway.js';
import { extractMemories } from '../memory/extractor.js';
import { extractPlanActions } from '../memory/planExtractor.js';
import { recallMemories } from '../memory/recall.js';

const HISTORY_FOR_REPLY = 30;
const HISTORY_FOR_MEMORY = 4;

export interface ExchangeResult {
  userMessage: ChatMessage;
  assistantMessage: ChatMessage;
  createdMemories: MemoryRecord[];
  updatedPlanItems?: PlanItem[];
  providerUsed: string;
}

/**
 * One chat turn: generates the companion's reply and, in parallel, picks out new
 * memories from the user's message. Saves both. Throws if the reply fails; in that
 * case nothing is saved.
 */
export async function runExchange(params: {
  conversation: Conversation;
  user: UserProfile;
  content: string;
  image?: ImageAttachment;
  language: SupportedLanguage;
}): Promise<ExchangeResult> {
  const { conversation, user, content, image, language } = params;
  const character = getCharacterById(conversation.characterId) ?? COMPANION;

  const [history, memories, profile] = await Promise.all([
    repo().listMessages(conversation.id, HISTORY_FOR_REPLY),
    repo().listMemories(user.id, character.id),
    repo().getProfileSummary(user.id),
  ]);
  const recallContext = [...history.slice(-4).map((m) => m.content), content].join('\n');
  const recalled = recallMemories(memories, recallContext);

  const userMessage: ChatMessage = {
    id: newId('msg'),
    conversationId: conversation.id,
    role: 'user',
    content,
    ...(image ? { imageDataUrl: `data:${image.mimeType};base64,${image.base64}` } : {}),
    createdAt: new Date().toISOString(),
  };

  const companionName = companionNameFor(user, language);
  const todayStory = storyOfDayFor(
    new Date().toISOString().slice(0, 10),
    language,
    companionName,
    user.storyChapter ?? 0,
  );

  const [result, extracted, planExtraction] = await Promise.all([
    generateCompanionReply({
      systemPrompt: buildCharacterSystemPrompt({
        character,
        user,
        memories: recalled,
        language,
        profileSummary: profile?.summary,
        planItems: user.planItems,
        story: todayStory,
      }),
      history,
      userMessage: content,
      userImage: image,
      character,
      language,
      userName: user.displayName,
      companionName: companionNameFor(user, language),
    }),
    user.memoryPaused
      ? Promise.resolve([])
      : extractMemories({
          userMessage: image ? `[Shared a photo] ${content}` : content,
          recentHistory: history.slice(-HISTORY_FOR_MEMORY),
          existing: memories,
          language,
          userName: user.displayName,
          characterName: companionNameFor(user, language),
        }),
    extractPlanActions({
      userMessage: content,
      existingPlans: user.planItems ?? [],
      language,
      userName: user.displayName,
    }),
  ]);

  // Strictly after the user message, so ordering by time is always correct.
  const replyTime = new Date(Math.max(Date.now(), Date.parse(userMessage.createdAt) + 1));
  const assistantMessage: ChatMessage = {
    id: newId('msg'),
    conversationId: conversation.id,
    role: 'assistant',
    content: result.reply,
    createdAt: replyTime.toISOString(),
  };

  await repo().appendMessages(
    conversation.id,
    [userMessage, assistantMessage],
    assistantMessage.createdAt,
  );

  const createdMemories: MemoryRecord[] = extracted.map((m) => ({
    id: newId('mem'),
    userId: user.id,
    characterId: character.id,
    category: m.category,
    content: m.content,
    sourceMessageId: userMessage.id,
    isActive: true,
    createdAt: assistantMessage.createdAt,
    updatedAt: assistantMessage.createdAt,
  }));
  await repo().createMemories(createdMemories);

  if (planExtraction.changed) {
    await repo().updateUser(user.id, { planItems: planExtraction.next });
  }

  await repo().logEvent({
    userId: user.id,
    eventName: 'message_exchanged',
    metadata: {
      characterId: character.id,
      language,
      provider: result.providerUsed,
      hasImage: Boolean(image),
      memoriesCreated: createdMemories.length,
      plansAdded: planExtraction.addedCount,
      plansCompleted: planExtraction.completedCount,
    },
  });

  return {
    userMessage,
    assistantMessage,
    createdMemories,
    ...(planExtraction.changed ? { updatedPlanItems: planExtraction.next } : {}),
    providerUsed: result.providerUsed,
  };
}
