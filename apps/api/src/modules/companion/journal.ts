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
    .map((m) => (m.content.length > 60 ? `${m.content.slice(0, 60)}…` : m.content));
  return language === 'ckb'
    ? `ئەمڕۆ قسەمان کرد. تۆ باسی ئەمانەت کرد: ${said.map((s) => `«${s}»`).join('، ')}.`
    : `We talked today. You told me about: ${said.map((s) => `"${s}"`).join(', ')}.`;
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
          `You are ${name}, an AI companion, writing a short journal entry for ${user.displayName} about the conversation below.`,
          'Write 2 to 4 sentences addressed to them ("you"), warm and specific: what they shared, how they seemed, and one thing to remember or look forward to.',
          'No advice lists, no headings, no long quotes from the transcript.',
          language === 'ckb'
            ? 'Write in natural Central Kurdish (Sorani, Arabic script).'
            : 'Write in English.',
        ].join('\n'),
        messages: [{ role: 'user', content: transcript }],
        maxTokens: 300,
        temperature: 0.6,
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
