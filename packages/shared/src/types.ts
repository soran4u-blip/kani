export type SupportedLanguage = 'ckb' | 'en';

export type SubscriptionTier = 'free' | 'premium_monthly' | 'premium_annual';

export type SubscriptionStatus = 'active' | 'canceled' | 'expired';

export type SpiritAccessoryId =
  | 'none'
  | 'blossom_crown'
  | 'tea_scarf'
  | 'lantern_charm'
  | 'gold_sprout';

export type SpiritColorId = 'sage' | 'sky' | 'rose' | 'amber' | 'lavender';

export type ValleyPropId = 'campfire' | 'samovar' | 'pine_grove' | 'flower_ring' | 'stone_arch';

export interface PlacedValleyProp {
  id: ValleyPropId;
  slot: number;
}

export type RitualId = 'breathe' | 'proverb' | 'goal';

export type DailyQuestId = 'talk' | 'ritual' | 'memory';

export interface DailyQuest {
  id: DailyQuestId;
  completed: boolean;
  title?: string;
  energyReward?: number;
}

export type PlanCategory = 'goal' | 'plan' | 'list';

export interface PlanItem {
  id: string;
  category: PlanCategory;
  title: string;
  done: boolean;
  createdAt: string;
}

export type VibeDimensionId = 'spark' | 'calm' | 'roots' | 'curiosity' | 'drive';

export interface VibeDimension {
  id: VibeDimensionId;
  label: LocalizedText;
  emoji: string;
  color: string;
  score: number;
}

export interface CompanionStory {
  id: string;
  title: string;
  body: string;
  question: string;
  chapter?: number;
  totalChapters?: number;
  keepsakeEmoji?: string;
  keepsakeName?: string;
  unlockedCount?: number;
}

export interface VibeCardSnapshot {
  userName: string;
  companionName: string;
  archetype?: string;
  spiritColor: SpiritColorId;
  scores: Record<VibeDimensionId, number>;
}

export interface VibeCompareResult {
  resonance: number;
  friend: VibeCardSnapshot;
  strongestMatch: VibeDimensionId;
  summary: string;
}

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
  /** Equipped 3D accessory synced across devices. */
  accessoryId?: SpiritAccessoryId;
  /** Equipped 3D spirit color theme synced across devices. */
  spiritColor?: SpiritColorId;
  /** Placed custom 3D valley props synced across devices. */
  placedProps?: PlacedValleyProp[];
  /** Tolan-style structured Plans, Goals & Lists synced across devices. */
  planItems?: PlanItem[];
  /** Number of Zagros Valley story chapters unlocked by the user. */
  storyChapter?: number;
  /** Last local day (YYYY-MM-DD) the user discussed a story chapter. */
  storyLastDay?: string;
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

export interface UsageQuota {
  usedToday: number;
  dailyLimit: number;
  tier: SubscriptionTier;
}

export interface WeeklyRecap {
  weekStart: string;
  weekEnd: string;
  visitDays: number;
  journalEntries: number;
  memoriesAdded: number;
  goalsCount: number;
  messagesSent: number;
  ritualsCompleted: number;
  topCategories: Array<{ category: MemoryCategory; count: number }>;
  reflection: string;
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
