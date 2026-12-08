import { Platform } from 'react-native';
import Constants from 'expo-constants';
import {
  ChatMessage,
  CompanionStory,
  Conversation,
  DailyMoment,
  DailyQuest,
  DecorationId,
  DecorationRule,
  JournalEntry,
  MemoryRecord,
  PlanItem,
  ReadingAnswers,
  ReadingArchetype,
  RitualId,
  SubscriptionRecord,
  SubscriptionTier,
  SupportedLanguage,
  UsageQuota,
  UserProfile,
  ValleyStats,
  VibeDimension,
  WeeklyRecap,
} from '@kac/shared';
import { weatherLocation } from './location';

/** What the valley loads when it opens. */
export interface TodayResponse {
  moment: DailyMoment;
  stats: ValleyStats;
  earned: DecorationId[];
  next: { rule: DecorationRule; have: number } | null;
  quests?: DailyQuest[];
  story?: CompanionStory;
  dimensions?: VibeDimension[];
}

export interface VoiceStatus {
  provider: string;
  canTranscribe: boolean;
  canSpeak: boolean;
  canLive?: boolean;
}

const LOCAL_HOSTS = ['localhost', '127.0.0.1'];

/**
 * On web, a configured localhost API only works on this machine. When the page
 * is opened from another device (for example http://192.168.1.14:8081 on a
 * phone), talk to the API on the same host the page came from instead.
 */
function webBaseUrl(configured: string | undefined): string {
  if (!configured || typeof window === 'undefined') return configured ?? '';
  let parsed: URL;
  try {
    parsed = new URL(configured);
  } catch {
    return configured;
  }
  const pageHost = window.location.hostname;
  if (!LOCAL_HOSTS.includes(parsed.hostname) || LOCAL_HOSTS.includes(pageHost)) return configured;
  return `${parsed.protocol}//${pageHost}:${parsed.port || '4000'}`;
}

function resolveBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '');
  if (Platform.OS === 'web') return webBaseUrl(configured);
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

/** The device's time zone (e.g. "Asia/Baghdad"), so the companion knows the user's local time. */
export function deviceTimeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
  } catch {
    return undefined;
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
  const timeZone = deviceTimeZone();
  if (timeZone) headers['X-Time-Zone'] = timeZone;
  const location = weatherLocation();
  if (location) headers['X-User-Location'] = location;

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
    email?: string;
    password?: string;
    preferredLanguage: SupportedLanguage;
    isAdultVerified: true;
    aiDisclosureAccepted: true;
  }) {
    return request<{ token: string; user: UserProfile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(email: string, password: string) {
    return request<{ token: string; user: UserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  claimAccount(token: string, email: string, password: string) {
    return request<{ user: UserProfile }>(
      '/api/auth/claim-account',
      { method: 'POST', body: JSON.stringify({ email, password }) },
      token,
    );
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
        | 'accessoryId'
        | 'spiritColor'
        | 'placedProps'
        | 'planItems'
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
      updatedPlanItems?: PlanItem[];
      providerUsed: string;
      quota?: UsageQuota;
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

  /** `since` is the start of the user's local day, so quests reset at their midnight. */
  today(token: string, day: string, language: SupportedLanguage, since: string) {
    return request<TodayResponse>(
      `/api/companion/today?day=${encodeURIComponent(day)}&language=${language}&since=${encodeURIComponent(since)}`,
      {},
      token,
    );
  },

  async weeklyRecap(token: string, language: SupportedLanguage): Promise<WeeklyRecap> {
    const res = await request<{ recap: WeeklyRecap }>(
      `/api/companion/weekly?language=${language}`,
      {},
      token,
    );
    return res.recap;
  },

  completeRitual(
    token: string,
    payload: { ritual: RitualId; note?: string; language?: SupportedLanguage },
  ) {
    return request<{ ok: boolean; memory?: MemoryRecord }>(
      '/api/companion/ritual',
      { method: 'POST', body: JSON.stringify(payload) },
      token,
    );
  },

  storyReply(token: string, payload: { day: string; language: SupportedLanguage }) {
    return request<{ user: UserProfile; story: CompanionStory; advanced: boolean }>(
      '/api/companion/story-reply',
      { method: 'POST', body: JSON.stringify(payload) },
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

  getSubscription(token: string) {
    return request<{ subscription: SubscriptionRecord; quota: UsageQuota }>(
      '/api/subscriptions/me',
      {},
      token,
    );
  },

  selectSubscription(token: string, tier: SubscriptionTier) {
    return request<{ subscription: SubscriptionRecord; quota: UsageQuota }>(
      '/api/subscriptions/select',
      { method: 'POST', body: JSON.stringify({ tier }) },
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
