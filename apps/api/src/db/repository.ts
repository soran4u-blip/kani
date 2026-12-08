import type {
  AnalyticsSummary,
  ChatMessage,
  Conversation,
  DailyMoment,
  JournalEntry,
  MemoryCategory,
  MemoryRecord,
  SafetyReport,
  SubscriptionRecord,
  UserProfile,
} from '@kac/shared';

export interface AnalyticsItem {
  id: string;
  userId?: string;
  eventName: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export type UserPatch = Partial<
  Pick<
    UserProfile,
    | 'preferredLanguage'
    | 'notificationsEnabled'
    | 'memoryPaused'
    | 'selectedCharacterId'
    | 'readingArchetype'
    | 'onboardingCompleted'
    | 'voiceId'
    | 'accessoryId'
    | 'spiritColor'
    | 'placedProps'
    | 'planItems'
    | 'storyChapter'
    | 'storyLastDay'
    | 'checkinHour'
  >
> & {
  /** null clears the chosen name, going back to the companion's default. */
  companionName?: string | null;
};

export type MemoryPatch = Partial<{
  content: string;
  category: MemoryCategory;
  isActive: boolean;
}>;

/**
 * Storage used by every API route. Two implementations:
 * - PrismaRepository (PostgreSQL) when DATABASE_URL is set and reachable
 * - MemoryRepository (lost on restart) for quick local development
 */
export interface Repository {
  readonly kind: 'postgres' | 'memory';

  createUser(user: UserProfile, passwordHash?: string): Promise<UserProfile>;
  getUser(id: string): Promise<UserProfile | null>;
  getUserByEmail(email: string): Promise<{ user: UserProfile; passwordHash?: string } | null>;
  setUserCredentials(userId: string, email: string, passwordHash: string): Promise<UserProfile | null>;
  updateUser(id: string, patch: UserPatch): Promise<UserProfile | null>;
  listUsers(limit: number): Promise<UserProfile[]>;

  getSubscription(userId: string): Promise<SubscriptionRecord | null>;
  saveSubscription(sub: SubscriptionRecord): Promise<SubscriptionRecord>;

  /** Most recently updated first. */
  listConversations(userId: string): Promise<Conversation[]>;
  getConversation(id: string): Promise<Conversation | null>;
  createConversation(conversation: Conversation, firstMessages: ChatMessage[]): Promise<void>;
  appendMessages(conversationId: string, messages: ChatMessage[], updatedAt: string): Promise<void>;
  /** Oldest first; when `limit` is given, only the last `limit` messages. */
  listMessages(conversationId: string, limit?: number): Promise<ChatMessage[]>;
  countUserMessagesSince(userId: string, sinceIso: string): Promise<number>;

  /** Newest first. */
  listMemories(userId: string, characterId?: string): Promise<MemoryRecord[]>;
  getMemory(id: string): Promise<MemoryRecord | null>;
  createMemories(memories: MemoryRecord[]): Promise<void>;
  updateMemory(id: string, patch: MemoryPatch): Promise<MemoryRecord | null>;
  deleteMemory(id: string): Promise<void>;

  /** The short profile written by the nightly memory tidy. */
  getProfileSummary(userId: string): Promise<{ summary: string; updatedAt: string } | null>;
  setProfileSummary(userId: string, summary: string): Promise<void>;

  createJournalEntry(entry: JournalEntry): Promise<JournalEntry>;
  /** Newest first. */
  listJournalEntries(userId: string, limit: number): Promise<JournalEntry[]>;
  countJournalEntries(userId: string): Promise<number>;

  getDailyMoment(userId: string, day: string): Promise<DailyMoment | null>;
  /** Saves the moment for that day; if one already exists, keeps and returns it. */
  saveDailyMoment(userId: string, moment: DailyMoment): Promise<DailyMoment>;
  /** Number of distinct days with a daily moment, i.e. days the valley was opened. */
  countDailyMoments(userId: string): Promise<number>;
  listDailyMomentsSince(userId: string, sinceDay: string): Promise<DailyMoment[]>;

  createReport(report: SafetyReport): Promise<void>;
  listReports(limit: number): Promise<SafetyReport[]>;
  updateReportStatus(id: string, status: SafetyReport['status']): Promise<SafetyReport | null>;

  logEvent(event: Omit<AnalyticsItem, 'id' | 'createdAt'>): Promise<void>;
  countEventsSince(userId: string, eventName: string, sinceIso: string): Promise<number>;
  recentEvents(limit: number): Promise<AnalyticsItem[]>;

  summary(): Promise<AnalyticsSummary>;
}
