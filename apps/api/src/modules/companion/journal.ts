import {
  ChatMessage,
  JournalEntry,
  SupportedLanguage,
  UserProfile,
  companionNameFor,
} from '@kac/shared';
import { newId, repo } from '../../db/index.js';
import { callModel, hasRealProvider, ProviderError } from '../ai/gateway.js';

const MESSAGES_TO_SUMMARISE = 24;

function simpleEntry(messages: ChatMessage[], language: SupportedLanguage): string {
  const said = messages
    .filter((m) => m.role === 'user')
    .slice(-3)
    .map((m) => (m.content.length > 70 ? `${m.content.slice(0, 70)}…` : m.content));
  return language === 'ckb'
    ? `ئەمڕۆ دڵت لە دۆڵەکەدا کردەوە. باسی ئەمانەت کرد: ${said.map((s) => `«${s}»`).join('، ')}. هەنگاوێکی ئارام لەگەڵ خۆتدا بهێڵەرەوە بۆ بەیانی.`
    : `You opened up in the valley today. You shared about ${said.map((s) => `"${s}"`).join(', ')}, taking a thoughtful pause for yourself as you look gently ahead.`;
}

/**
 * Writes a short journal entry about the latest part of a conversation, in the
 * companion's voice, and saves it. Returns null when the user has said nothing yet.
 */
export async function writeJournalEntry(params: {
  user: UserProfile;
  conversationId: string;
  language: SupportedLanguage;
}): Promise<JournalEntry | null> {
  const { user, conversationId, language } = params;
  const messages = (await repo().listMessages(conversationId, MESSAGES_TO_SUMMARISE)).filter(
    (m) => m.role !== 'system',
  );
  if (!messages.some((m) => m.role === 'user')) return null;

  const name = companionNameFor(user, language);
  let content = simpleEntry(messages, language);
  if (hasRealProvider()) {
    try {
      const transcript = messages
        .map((m) => `${m.role === 'user' ? user.displayName : name}: ${m.content}`)
        .join('\n');
      const written = await callModel({
        system: [
          `You are ${name}, a warm Zagros mountain spirit companion, writing today's cohesive Diary Page for ${user.displayName} from the conversation below.`,
          'Write 3 to 5 warm sentences addressed to them ("you"), weaving together: (1) their emotional mood or energy today, (2) any people, moments, or themes they mentioned, (3) any small win or effort worth celebrating, and (4) one gentle thought or intention to carry forward.',
          'Keep it flowing like an intimate diary note — no bullet lists, no headings, no emojis, and no long verbatim transcript quotes.',
          language === 'ckb'
            ? 'Write in natural Central Kurdish (Sorani, Arabic script).'
            : 'Write in English.',
        ].join('\n'),
        messages: [{ role: 'user', content: transcript }],
        maxTokens: 340,
        temperature: 0.62,
      });
      if (written.trim()) content = written.trim();
    } catch (err) {
      const detail = err instanceof ProviderError ? `${err.status}` : String(err);
      console.warn(`[journal] Using simple entry: ${detail}`);
    }
  }

  return repo().createJournalEntry({
    id: newId('jrn'),
    userId: user.id,
    conversationId,
    content,
    createdAt: new Date().toISOString(),
  });
}
