export type SupportedLanguage = 'ckb' | 'en';

export type SubscriptionTier = 'free' | 'premium_monthly' | 'premium_annual';

export type SubscriptionStatus = 'active' | 'canceled' | 'expired';

export interface LocalizedText {
  ckb: string;
  en: string;
}

export interface UserProfile {
  id: string;
  email?: string;
  displayName: string;
  preferredLanguage: SupportedLanguage;
  isAdultVerified: boolean;
  aiDisclosureAccepted: boolean;
  memoryPaused: boolean;
  notificationsEnabled: boolean;
  selectedCharacterId?: string;
  readingArchetype?: string;
  /** False until the user has finished the reading, paywall and check-in steps. */
  onboardingCompleted: boolean;
  /** The name the user gave their companion; absent means its default name. */
  companionName?: string;
  /** Voice picked for spoken replies, one of VOICE_OPTIONS. */
  voiceId?: string;
  /** Local hour (0-23) for the daily check-in. */
  checkinHour: number;
  createdAt: string;
}

/** A short entry the companion writes about a conversation. */
export interface JournalEntry {
  id: string;
  userId: string;
  conversationId?: string;
  content: string;
  createdAt: string;
}

/** The home screen's daily line and activity for one local day. */
export interface DailyMoment {
  /** Local date, YYYY-MM-DD. */
  day: string;
  line: string;
  activity: string;
}

export interface CharacterWorld {
  id: string;
  name: LocalizedText;
  description: LocalizedText;
  themeColor: string;
  accentColor: string;
  backdropColor: string;
  dailyActivityPrompt: LocalizedText;
  ambientElements: LocalizedText[];
}

export interface CharacterDefinition {
  id: string;
  slug: string;
  name: LocalizedText;
  tagline: LocalizedText;
  archetype: LocalizedText;
  backgroundStory: LocalizedText;
  personalityTraits: LocalizedText[];
  soraniStyleGuide: string;
  knowledgeBoundaries: string[];
  safetyBoundaries: string[];
  suggestedTopics: LocalizedText[];
  sampleGreeting: LocalizedText;
  sampleNotification: LocalizedText;
  world: CharacterWorld;
  avatarKey: string;
  isFreeTierAvailable: boolean;
  version: number;
}

export interface Conversation {
  id: string;
  userId: string;
  characterId: string;
  title: string;
  language: SupportedLanguage;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  imageDataUrl?: string;
  createdAt: string;
}

export type MemoryCategory = 'preference' | 'life_event' | 'goal' | 'pattern' | 'note';

export interface MemoryRecord {
  id: string;
  userId: string;
  characterId: string;
  category: MemoryCategory;
  content: string;
  sourceMessageId?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SubscriptionRecord {
  id: string;
  userId: string;
  tier: SubscriptionTier;
  status: SubscriptionStatus;
  dailyMessageLimit: number;
  voiceMinutesAllocated: number;
  currentPeriodEnd?: string;
}

export interface SafetyReport {
  id: string;
  userId: string;
  conversationId?: string;
  messageId?: string;
  reason: string;
  details?: string;
  status: 'open' | 'reviewed' | 'resolved';
  createdAt: string;
}

export interface AnalyticsSummary {
  totalUsers: number;
  activeConversations: number;
  totalMessages: number;
  totalMemories: number;
  openReports: number;
  premiumUsers: number;
}

export interface VoiceConfig {
  enabled: boolean;
  language: SupportedLanguage;
  voiceId?: string;
  speakingRate?: number;
}
