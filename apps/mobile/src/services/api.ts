import { Platform } from 'react-native';
import Constants from 'expo-constants';
import {
  ChatMessage,
  Conversation,
  DailyMoment,
  DecorationId,
  DecorationRule,
  JournalEntry,
  MemoryRecord,
  ReadingAnswers,
  ReadingArchetype,
  SupportedLanguage,
  UserProfile,
  ValleyStats,
} from '@kac/shared';

/** What the valley loads when it opens. */
export interface TodayResponse {
  moment: DailyMoment;
  stats: ValleyStats;
  earned: DecorationId[];
  next: { rule: DecorationRule; have: number } | null;
}

export interface VoiceStatus {
  provider: string;
  canTranscribe: boolean;
  canSpeak: boolean;
  canLive?: boolean;
}

const LOCAL_HOSTS = ['localhost', '127.0.0.1'];

/**
 * Where the API lives. A configured non-local URL always wins. Otherwise, on a
 * phone or emulator "localhost" is the device itself, so in development we use
 * the computer that serves the JavaScript bundle (Metro), on the API's port.
 * When that host is itself localhost (USB or emulator), `adb reverse` forwards it.
 */
function resolveBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '');
  if (Platform.OS === 'web') return configured ?? '';
  const target = configured ?? 'http://localhost:3000';

  let parsed: URL;
  try {
    parsed = new URL(target);
  } catch {
    return target;
  }
  if (!LOCAL_HOSTS.includes(parsed.hostname)) return target;

  const devHost = Constants.expoConfig?.hostUri?.split(':')[0];
  if (!devHost) return target;
  return `${parsed.protocol}//${devHost}:${parsed.port || '3000'}`;
}

export const BASE_URL = resolveBaseUrl();

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    const body = await res.text();
    throw new ApiError(res.status, body || `Request failed: ${res.status}`);
  }

  return (await res.json()) as T;
}

export const api = {
  register(payload: {
    displayName: string;
    preferredLanguage: SupportedLanguage;
    isAdultVerified: true;
    aiDisclosureAccepted: true;
  }) {
    return request<{ token: string; user: UserProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  me(token: string) {
    return request<{ user: UserProfile }>('/api/auth/me', {}, token);
  },

  updateProfile(
    token: string,
    payload: Partial<
      Pick<
        UserProfile,
        | 'preferredLanguage'
        | 'notificationsEnabled'
        | 'memoryPaused'
        | 'onboardingCompleted'
        | 'voiceId'
        | 'checkinHour'
      >
    > & { companionName?: string | null },
  ) {
    return request<{ user: UserProfile }>(
      '/api/auth/me',
      { method: 'PATCH', body: JSON.stringify(payload) },
      token,
    );
  },

  submitReading(token: string, answers: ReadingAnswers, language: SupportedLanguage) {
    return request<{ user: UserProfile; archetype: ReadingArchetype; memories: MemoryRecord[] }>(
      '/api/onboarding/reading',
      { method: 'POST', body: JSON.stringify({ answers, language }) },
      token,
    );
  },

  createConversation(token: string, language: SupportedLanguage) {
    return request<{ conversation: Conversation; messages: ChatMessage[] }>(
      '/api/conversations',
      { method: 'POST', body: JSON.stringify({ language }) },
      token,
    );
  },

  listConversations(token: string) {
    return request<{ conversations: Conversation[] }>('/api/conversations', {}, token);
  },

  getMessages(token: string, conversationId: string) {
    return request<{ conversation: Conversation; messages: ChatMessage[] }>(
      `/api/conversations/${conversationId}/messages`,
      {},
      token,
    );
  },

  sendMessage(
    token: string,
    conversationId: string,
    content: string,
    language: SupportedLanguage,
    image?: { base64: string; mimeType: string },
  ) {
    return request<{
      userMessage: ChatMessage;
      assistantMessage: ChatMessage;
      createdMemories: MemoryRecord[];
      providerUsed: string;
    }>(
      `/api/conversations/${conversationId}/messages`,
      { method: 'POST', body: JSON.stringify({ content, language, ...(image ? { image } : {}) }) },
      token,
    );
  },

  listMemories(token: string, characterId: string) {
    return request<{ memories: MemoryRecord[] }>(
      `/api/memories?characterId=${encodeURIComponent(characterId)}`,
      {},
      token,
    );
  },

  addMemory(token: string, characterId: string, content: string) {
    return request<{ memory: MemoryRecord }>(
      '/api/memories',
      {
        method: 'POST',
        body: JSON.stringify({ characterId, category: 'note', content }),
      },
      token,
    );
  },

  updateMemory(token: string, memoryId: string, content: string) {
    return request<{ memory: MemoryRecord }>(
      `/api/memories/${memoryId}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ content }),
      },
      token,
    );
  },

  deleteMemory(token: string, memoryId: string) {
    return request<{ deleted: boolean }>(
      `/api/memories/${memoryId}`,
      { method: 'DELETE' },
      token,
    );
  },

  today(token: string, day: string, language: SupportedLanguage) {
    return request<TodayResponse>(
      `/api/companion/today?day=${encodeURIComponent(day)}&language=${language}`,
      {},
      token,
    );
  },

  listJournal(token: string) {
    return request<{ entries: JournalEntry[] }>('/api/companion/journal', {}, token);
  },

  writeJournal(token: string, conversationId: string, language: SupportedLanguage) {
    return request<{ entry: JournalEntry }>(
      '/api/companion/journal',
      { method: 'POST', body: JSON.stringify({ conversationId, language }) },
      token,
    );
  },

  voiceStatus(token: string) {
    return request<VoiceStatus>('/api/voice/status', {}, token);
  },

  transcribe(token: string, audio: string, mimeType: string, language: SupportedLanguage) {
    return request<{ text: string }>(
      '/api/voice/transcribe',
      { method: 'POST', body: JSON.stringify({ audio, mimeType, language }) },
      token,
    );
  },

  speak(token: string, text: string, language: SupportedLanguage, voiceId?: string) {
    return request<{ audio: string; mimeType: string }>(
      '/api/voice/speak',
      { method: 'POST', body: JSON.stringify({ text, language, voiceId }) },
      token,
    );
  },

  submitReport(
    token: string,
    payload: { conversationId?: string; messageId?: string; reason: string },
  ) {
    return request<{ report: unknown }>(
      '/api/safety/reports',
      { method: 'POST', body: JSON.stringify(payload) },
      token,
    );
  },
};
