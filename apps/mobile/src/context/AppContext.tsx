import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ChatMessage,
  COMPANION,
  COMPANION_STRINGS,
  Conversation,
  DAILY_QUEST_COPY,
  dailyQuestTitle,
  DailyQuestId,
  JournalEntry,
  MemoryRecord,
  PlacedValleyProp,
  PlanCategory,
  PlanItem,
  ReadingAnswers,
  RitualId,
  SpiritAccessoryId,
  SpiritColorId,
  SubscriptionRecord,
  SubscriptionTier,
  SupportedLanguage,
  UI_STRINGS,
  UIStrings,
  UsageQuota,
  UserProfile,
  VALLEY_PROPS,
  ValleyPropId,
  WeeklyRecap,
  checkinMessageFor,
  companionNameFor,
  computeVibeDimensions,
  dailyFallbackFor,
  earnedDecorations,
  greetingFor,
  nextDecoration,
  scoreReading,
  storyOfDayFor,
  voiceOptionFor,
} from '@kac/shared';
import { api, ApiError, TodayResponse, VoiceStatus } from '../services/api';
import {
  cancelCheckins,
  ensureCheckinPermission,
  localDay,
  onCheckinOpened,
  scheduleCheckins,
} from '../services/checkins';
import { Recording, playAudio, speakOnDevice, stopSpeaking } from '../services/voice';
import { loadWeatherSetting, setWeatherEnabled } from '../services/location';

const STORAGE_KEYS = {
  token: 'kac.token',
  user: 'kac.user',
  speakReplies: 'kac.speakReplies',
  accessory: 'kac.accessory',
  spiritColor: 'kac.spiritColor',
  placedProps: 'kac.placedProps',
  planItems: 'kac.planItems',
} as const;

async function saveSession(token: string, user: UserProfile) {
  await AsyncStorage.multiSet([
    [STORAGE_KEYS.token, token],
    [STORAGE_KEYS.user, JSON.stringify(user)],
  ]);
}

async function clearSession() {
  await AsyncStorage.multiRemove([STORAGE_KEYS.token, STORAGE_KEYS.user]);
}

const greetingMessage = (
  user: UserProfile | null,
  language: SupportedLanguage,
): ChatMessage => ({
  id: 'local_greet',
  conversationId: 'local_conv',
  role: 'assistant',
  content: greetingFor(user, language),
  createdAt: new Date().toISOString(),
});

export type ScreenName =
  | 'auth'
  | 'reading'
  | 'match'
  | 'name'
  | 'voice'
  | 'paywall'
  | 'checkin'
  | 'world'
  | 'chat'
  | 'notebook'
  | 'journal';

/** Notebook entries created by the onboarding reading carry this source. */
const READING_SOURCE = 'onboarding_reading';

/** Where a signed-in user belongs: the next onboarding step, or their world. */
function homeScreenFor(user: UserProfile): ScreenName {
  if (user.onboardingCompleted) return 'world';
  return user.readingArchetype ? 'match' : 'reading';
}

/** The request never got an answer from the server (offline, wrong address, server down). */
function isUnreachable(err: unknown): boolean {
  return !(err instanceof ApiError);
}

function parseApiError(err: unknown, fallback: string): string {
  if (err instanceof ApiError) {
    try {
      const parsed = JSON.parse(err.message) as { error?: string };
      if (parsed?.error) return parsed.error;
    } catch {
      // plain text body
    }
    return err.message || fallback;
  }
  return fallback;
}

interface AppContextValue {
  /** True while a saved session is being restored at launch. */
  booting: boolean;
  screen: ScreenName;
  setScreen: (screen: ScreenName) => void;
  language: SupportedLanguage;
  isRTL: boolean;
  strings: UIStrings;
  toggleLanguage: () => void;
  token: string | null;
  user: UserProfile | null;
  conversation: Conversation | null;
  messages: ChatMessage[];
  memories: MemoryRecord[];
  sendingMessage: boolean;
  lastPlantedMemory: MemoryRecord | null;
  clearLastPlantedMemory: () => void;
  accessory: SpiritAccessoryId;
  setAccessory: (id: SpiritAccessoryId) => void;
  spiritColor: SpiritColorId;
  setSpiritColor: (id: SpiritColorId) => void;
  placedProps: PlacedValleyProp[];
  toggleValleyProp: (id: ValleyPropId) => void;
  planItems: PlanItem[];
  addPlanItem: (category: PlanCategory, title: string) => void;
  togglePlanItem: (id: string) => void;
  deletePlanItem: (id: string) => void;
  subscription: SubscriptionRecord | null;
  quota: UsageQuota | null;
  quotaError: string | null;
  /** A chat message that could not be sent, shown above the chat until dismissed. */
  chatError: string | null;
  clearChatError: () => void;
  clearQuotaError: () => void;
  registerUser: (
    displayName: string,
    email?: string,
    password?: string,
  ) => Promise<string | null>;
  loginUser: (email: string, password: string) => Promise<string | null>;
  claimAccount: (email: string, password: string) => Promise<string | null>;
  selectPlan: (tier: SubscriptionTier) => Promise<boolean>;
  signOut: () => Promise<void>;
  /** Saves the reading answers and moves on to the match. False if saving failed. */
  submitReading: (answers: ReadingAnswers) => Promise<boolean>;
  /** Saves the check-in choice, finishes onboarding and opens the world. */
  completeOnboarding: (allowCheckins: boolean, checkinHour?: number) => Promise<void>;
  /** The companion's name as the user sees it (their choice or the default). */
  companionName: string;
  /** Saves name, voice or check-in settings. A null name goes back to the default. */
  saveCompanionSettings: (patch: {
    companionName?: string | null;
    voiceId?: string;
    checkinHour?: number;
    notificationsEnabled?: boolean;
  }) => Promise<void>;
  /** Today's line and activity, and the valley's decorations. */
  today: TodayResponse | null;
  loadToday: () => Promise<void>;
  loadWeeklyRecap: () => Promise<WeeklyRecap | null>;
  completeRitual: (ritual: RitualId, note?: string) => Promise<MemoryRecord | null>;
  journal: JournalEntry[];
  loadJournal: () => Promise<void>;
  /** Writes a journal entry about the current conversation. False if it could not. */
  saveJournal: () => Promise<boolean>;
  hasUnsavedChatForDiary: boolean;
  planSyncTick: number;
  advanceStoryChapter: () => Promise<void>;
  syncAfterLiveTurn: (conversationId?: string, planUpdated?: boolean) => void;
  voiceStatus: VoiceStatus | null;
  /** Turns a recording into text, or null when speech to text is not available. */
  transcribe: (recording: Recording) => Promise<string | null>;
  speakReplies: boolean;
  toggleSpeakReplies: () => void;
  /** Whether the companion may know the weather where the user is. */
  weatherOn: boolean;
  /** Turns weather on or off; resolves false if location was refused. */
  setWeatherOn: (on: boolean) => Promise<boolean>;
  /** True while the companion is speaking a reply aloud. */
  speaking: boolean;
  /** Speaks text in the chosen voice (server voice when available, else the phone's). */
  speak: (text: string, voiceId?: string) => void;
  openChat: () => Promise<void>;
  sendChatMessage: (
    text: string,
    image?: { base64: string; mimeType: string; dataUrl: string },
  ) => Promise<boolean>;
  loadMemories: () => Promise<void>;
  addMemory: (content: string) => Promise<void>;
  updateMemory: (id: string, content: string) => Promise<void>;
  deleteMemory: (id: string) => Promise<void>;
  toggleMemoryPause: () => Promise<void>;
  reportMessage: (messageId: string) => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [booting, setBooting] = useState(true);
  const [screen, setScreen] = useState<ScreenName>('auth');
  const [language, setLanguage] = useState<SupportedLanguage>('ckb');
  const [token, setToken] = useState<string | null>(null);
  const [user, setUserState] = useState<UserProfile | null>(null);
  const [conversation, setConversationState] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [memories, setMemories] = useState<MemoryRecord[]>([]);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [lastPlantedMemory, setLastPlantedMemory] = useState<MemoryRecord | null>(null);
  const [accessory, setAccessoryState] = useState<SpiritAccessoryId>('none');
  const [spiritColor, setSpiritColorState] = useState<SpiritColorId>('sage');
  const [placedProps, setPlacedProps] = useState<PlacedValleyProp[]>([]);
  const [planItems, setPlanItems] = useState<PlanItem[]>([]);
  const [subscription, setSubscription] = useState<SubscriptionRecord | null>(null);
  const [quota, setQuota] = useState<UsageQuota | null>(null);
  const [quotaError, setQuotaError] = useState<string | null>(null);
  const [chatError, setChatError] = useState<string | null>(null);
  const [today, setToday] = useState<TodayResponse | null>(null);
  const [journal, setJournal] = useState<JournalEntry[]>([]);
  const [hasUnsavedChatForDiary, setHasUnsavedChatForDiary] = useState(false);
  const [planSyncTick, setPlanSyncTick] = useState(0);
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus | null>(null);
  const [speakReplies, setSpeakReplies] = useState(false);
  const [weatherOn, setWeatherOnState] = useState(false);

  useEffect(() => {
    loadWeatherSetting()
      .then(setWeatherOnState)
      .catch(() => undefined);
  }, []);
  const [speaking, setSpeaking] = useState(false);

  // Refs let actions that run back to back (open chat, then send) see the latest values.
  const conversationRef = useRef<Conversation | null>(null);
  const setConversation = (conv: Conversation | null) => {
    conversationRef.current = conv;
    setConversationState(conv);
  };

  /** Applies synced visual customizations from the server user profile. */
  const syncValleyLookFromUser = (u: UserProfile) => {
    if (u.accessoryId) {
      setAccessoryState(u.accessoryId);
      AsyncStorage.setItem(STORAGE_KEYS.accessory, u.accessoryId).catch(() => undefined);
    }
    if (u.spiritColor) {
      setSpiritColorState(u.spiritColor);
      AsyncStorage.setItem(STORAGE_KEYS.spiritColor, u.spiritColor).catch(() => undefined);
    }
    if (Array.isArray(u.placedProps)) {
      setPlacedProps(u.placedProps);
      AsyncStorage.setItem(STORAGE_KEYS.placedProps, JSON.stringify(u.placedProps)).catch(
        () => undefined,
      );
    }
    if (Array.isArray(u.planItems)) {
      setPlanItems(u.planItems);
      AsyncStorage.setItem(STORAGE_KEYS.planItems, JSON.stringify(u.planItems)).catch(
        () => undefined,
      );
    }
  };

  /** Updates the profile and keeps the copy saved on the device in step. */
  const setUser = (next: UserProfile) => {
    setUserState(next);
    if (token) {
      AsyncStorage.setItem(STORAGE_KEYS.user, JSON.stringify(next)).catch(() => undefined);
    }
  };

  const refreshSubscription = async (authToken: string) => {
    try {
      const res = await api.getSubscription(authToken);
      setSubscription(res.subscription);
      setQuota(res.quota);
    } catch {
      // keep existing state when offline
    }
  };

  // Restore a saved session at launch.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [
          [, savedToken],
          [, savedUser],
          [, savedSpeak],
          [, savedAccessory],
          [, savedColor],
          [, savedProps],
          [, savedPlans],
        ] = await AsyncStorage.multiGet([
          STORAGE_KEYS.token,
          STORAGE_KEYS.user,
          STORAGE_KEYS.speakReplies,
          STORAGE_KEYS.accessory,
          STORAGE_KEYS.spiritColor,
          STORAGE_KEYS.placedProps,
          STORAGE_KEYS.planItems,
        ]);
        if (savedSpeak === '1') setSpeakReplies(true);
        if (savedAccessory) setAccessoryState(savedAccessory as SpiritAccessoryId);
        if (savedColor) setSpiritColorState(savedColor as SpiritColorId);
        if (savedProps) {
          try {
            const parsed = JSON.parse(savedProps) as PlacedValleyProp[];
            if (Array.isArray(parsed)) setPlacedProps(parsed);
          } catch {
            // ignore corrupt cache
          }
        }
        if (savedPlans) {
          try {
            const parsed = JSON.parse(savedPlans) as PlanItem[];
            if (Array.isArray(parsed)) setPlanItems(parsed);
          } catch {
            // ignore corrupt cache
          }
        }
        if (!savedToken) return;

        let restored: UserProfile | null = null;
        try {
          restored = (await api.me(savedToken)).user;
          await AsyncStorage.setItem(STORAGE_KEYS.user, JSON.stringify(restored));
        } catch (err) {
          if (err instanceof ApiError && (err.status === 401 || err.status === 404)) {
            await clearSession();
            return;
          }
          restored = savedUser ? (JSON.parse(savedUser) as UserProfile) : null;
        }
        if (!restored || cancelled) return;

        setToken(savedToken);
        setUserState(restored);
        setLanguage(restored.preferredLanguage);
        syncValleyLookFromUser(restored);
        setScreen(homeScreenFor(restored));
        api
          .listMemories(savedToken, COMPANION.id)
          .then((res) => {
            if (!cancelled) setMemories(res.memories);
          })
          .catch(() => undefined);
        void refreshSubscription(savedToken);
      } catch {
        // Storage unavailable: start fresh.
      } finally {
        if (!cancelled) setBooting(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const isRTL = language === 'ckb';
  const chosenName = user?.companionName?.trim();
  // Screen text names the companion; use the name the user chose, if any.
  const strings = useMemo<UIStrings>(() => {
    const base = UI_STRINGS[language];
    if (!chosenName) return base;
    const defaultName = COMPANION.name[language];
    return Object.fromEntries(
      Object.entries(base).map(([key, value]) => [
        key,
        typeof value === 'string' ? value.split(defaultName).join(chosenName) : value,
      ]),
    ) as UIStrings;
  }, [language, chosenName]);

  const toggleLanguage = () => {
    const next: SupportedLanguage = language === 'ckb' ? 'en' : 'ckb';
    setLanguage(next);
    if (user) setUser({ ...user, preferredLanguage: next });
    if (token) {
      api.updateProfile(token, { preferredLanguage: next }).catch(() => undefined);
    }
  };

  const registerUser = async (
    displayName: string,
    email?: string,
    password?: string,
  ): Promise<string | null> => {
    try {
      const res = await api.register({
        displayName,
        ...(email ? { email } : {}),
        ...(password ? { password } : {}),
        preferredLanguage: language,
        isAdultVerified: true,
        aiDisclosureAccepted: true,
      });
      setToken(res.token);
      setUserState(res.user);
      syncValleyLookFromUser(res.user);
      await saveSession(res.token, res.user).catch(() => undefined);
      void refreshSubscription(res.token);
      setScreen('reading');
      return null;
    } catch (err) {
      // Explicit validation/conflict error from server (e.g. duplicate email)
      if (err instanceof ApiError && err.status >= 400 && err.status < 500) {
        return parseApiError(err, 'Could not register');
      }
      if (isUnreachable(err)) return COMPANION_STRINGS.serverUnreachable[language];
      return parseApiError(err, 'Could not register');
    }
  };

  const loginUser = async (email: string, password: string): Promise<string | null> => {
    try {
      const res = await api.login(email, password);
      setToken(res.token);
      setUserState(res.user);
      setLanguage(res.user.preferredLanguage);
      syncValleyLookFromUser(res.user);
      await saveSession(res.token, res.user).catch(() => undefined);
      setConversation(null);
      setMessages([]);
      api
        .listMemories(res.token, COMPANION.id)
        .then((m) => setMemories(m.memories))
        .catch(() => undefined);
      void refreshSubscription(res.token);
      setScreen(homeScreenFor(res.user));
      return null;
    } catch (err) {
      if (isUnreachable(err)) return COMPANION_STRINGS.serverUnreachable[language];
      return parseApiError(err, COMPANION_STRINGS.authInvalidCredentials[language]);
    }
  };

  const claimAccount = async (email: string, password: string): Promise<string | null> => {
    if (!token) return 'Not signed in';
    try {
      const res = await api.claimAccount(token, email, password);
      setUser(res.user);
      return null;
    } catch (err) {
      return parseApiError(err, 'Could not save account');
    }
  };

  const selectPlan = async (tier: SubscriptionTier): Promise<boolean> => {
    if (!token) {
      setSubscription({
        id: 'local_sub',
        userId: user?.id ?? 'local_user',
        tier,
        status: 'active',
        dailyMessageLimit: tier === 'free' ? 25 : 500,
        voiceMinutesAllocated: tier === 'free' ? 0 : 60,
      });
      setQuota({
        usedToday: quota?.usedToday ?? 0,
        dailyLimit: tier === 'free' ? 25 : 500,
        tier,
      });
      return true;
    }
    try {
      const res = await api.selectSubscription(token, tier);
      setSubscription(res.subscription);
      setQuota(res.quota);
      setQuotaError(null);
      return true;
    } catch {
      return false;
    }
  };

  const signOut = async () => {
    await cancelCheckins().catch(() => undefined);
    await clearSession().catch(() => undefined);
    setToken(null);
    setUserState(null);
    setConversation(null);
    setMessages([]);
    setMemories([]);
    setJournal([]);
    setHasUnsavedChatForDiary(false);
    setPlanItems([]);
    AsyncStorage.removeItem(STORAGE_KEYS.planItems).catch(() => undefined);
    setToday(null);
    setSubscription(null);
    setQuota(null);
    setQuotaError(null);
    setScreen('auth');
  };

  const submitReading = async (answers: ReadingAnswers): Promise<boolean> => {
    if (!user) return false;
    const keepOthers = (prev: MemoryRecord[]) =>
      prev.filter((m) => m.sourceMessageId !== READING_SOURCE);

    if (token) {
      try {
        const res = await api.submitReading(token, answers, language);
        setUser(res.user);
        setMemories((prev) => [...res.memories, ...keepOthers(prev)]);
        setScreen('match');
        return true;
      } catch {
        return false;
      }
    }

    const result = scoreReading(answers, language);
    const now = new Date().toISOString();
    setUser({ ...user, readingArchetype: result.archetype, selectedCharacterId: COMPANION.id });
    setMemories((prev) => [
      ...result.memories.map((m, i) => ({
        id: `local_reading_${i}`,
        userId: user.id,
        characterId: COMPANION.id,
        category: m.category,
        content: m.content,
        sourceMessageId: READING_SOURCE,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      })),
      ...keepOthers(prev),
    ]);
    setScreen('match');
    return true;
  };

  const completeOnboarding = async (allowCheckins: boolean, checkinHour?: number) => {
    if (!user) return;
    const allowed = allowCheckins ? await ensureCheckinPermission().catch(() => false) : false;
    const enabled = allowCheckins && (allowed || Platform.OS === 'web');
    const hour = checkinHour ?? user.checkinHour ?? 20;
    setUser({ ...user, notificationsEnabled: enabled, onboardingCompleted: true, checkinHour: hour });
    if (token) {
      await api
        .updateProfile(token, {
          notificationsEnabled: enabled,
          onboardingCompleted: true,
          checkinHour: hour,
        })
        .catch(() => undefined);
    }
    setScreen('world');
  };

  const companionName = companionNameFor(user, language);

  const saveCompanionSettings: AppContextValue['saveCompanionSettings'] = async (patch) => {
    if (!user) return;
    const next: UserProfile = { ...user };
    if (patch.companionName !== undefined) next.companionName = patch.companionName?.trim() || undefined;
    if (patch.voiceId !== undefined) next.voiceId = patch.voiceId;
    if (patch.checkinHour !== undefined) next.checkinHour = patch.checkinHour;
    if (patch.notificationsEnabled !== undefined) {
      next.notificationsEnabled = patch.notificationsEnabled
        ? (await ensureCheckinPermission().catch(() => false)) || Platform.OS === 'web'
        : false;
    }
    setUser(next);
    if (token) {
      try {
        const res = await api.updateProfile(token, {
          ...patch,
          ...(patch.notificationsEnabled !== undefined
            ? { notificationsEnabled: next.notificationsEnabled }
            : {}),
        });
        setUser(res.user);
      } catch {
        // Keep the change on the device.
      }
    }
  };

  const loadToday = async () => {
    const now = new Date();
    const day = localDay(now);
    // Local midnight, so the server and the offline fallback agree on "today".
    const since = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
    if (token) {
      try {
        setToday(await api.today(token, day, language, since));
        return;
      } catch {
        // offline below
      }
    }
    const stats = {
      journalEntries: journal.length,
      visitDays: 1,
      goals: memories.filter((m) => m.isActive && m.category === 'goal').length,
      memories: memories.filter((m) => m.isActive).length,
    };
    const talkDone = messages.some((m) => m.role === 'user' && m.createdAt >= since);
    const memDone = memories.some(
      (m) =>
        m.isActive &&
        m.createdAt >= since &&
        m.sourceMessageId !== READING_SOURCE,
    );
    const quests = (['talk', 'ritual', 'memory'] as DailyQuestId[]).map((id) => ({
      id,
      title: dailyQuestTitle(id, language, companionNameFor(user, language)),
      completed: id === 'talk' ? talkDone : id === 'memory' ? memDone : false,
      energyReward: DAILY_QUEST_COPY[id].reward,
    }));
    setToday({
      moment: dailyFallbackFor(day, language),
      stats,
      earned: earnedDecorations(stats),
      next: nextDecoration(stats),
      quests,
      story: storyOfDayFor(
        day,
        language,
        companionNameFor(user, language),
        user?.storyChapter ?? 0,
      ),
      dimensions: computeVibeDimensions({
        archetype: user?.readingArchetype,
        stats,
        memories,
        planItems,
      }),
    });
  };

  const loadWeeklyRecap = async (): Promise<WeeklyRecap | null> => {
    if (token) {
      try {
        return await api.weeklyRecap(token, language);
      } catch {
        // fallback below
      }
    }
    const now = new Date();
    const start = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);
    return {
      weekStart: localDay(start),
      weekEnd: localDay(now),
      visitDays: today?.stats.visitDays ?? 1,
      journalEntries: journal.length,
      memoriesAdded: memories.length,
      goalsCount: memories.filter((m) => m.isActive && m.category === 'goal').length,
      messagesSent: messages.filter((m) => m.role === 'user').length,
      ritualsCompleted: 0,
      topCategories: [],
      reflection:
        language === 'ckb'
          ? 'هەفتەیەکی ئارام لە دۆڵەکەتدا بەڕێوە برد.'
          : 'You kept a calm, steady rhythm in your valley this week.',
    };
  };

  const completeRitual = async (ritual: RitualId, note?: string): Promise<MemoryRecord | null> => {
    if (token) {
      try {
        const res = await api.completeRitual(token, { ritual, note, language });
        if (res.memory) {
          setMemories((prev) => [res.memory!, ...prev]);
          setLastPlantedMemory(res.memory);
        }
        void loadToday();
        return res.memory ?? null;
      } catch {
        // fallback below
      }
    }
    if (note?.trim()) {
      const now = new Date().toISOString();
      const mem: MemoryRecord = {
        id: `local_ritual_${Date.now()}`,
        userId: user?.id ?? 'local_user',
        characterId: COMPANION.id,
        category: ritual === 'goal' ? 'goal' : 'note',
        content: note.trim(),
        isActive: true,
        createdAt: now,
        updatedAt: now,
      };
      setMemories((prev) => [mem, ...prev]);
      return mem;
    }
    return null;
  };

  const loadJournal = async () => {
    if (!token) return;
    try {
      setJournal((await api.listJournal(token)).entries);
    } catch {
      // ignore offline
    }
  };

  const saveJournal = async (): Promise<boolean> => {
    const conv = conversationRef.current;
    if (!token || !conv) return false;
    try {
      const { entry } = await api.writeJournal(token, conv.id, language);
      setJournal((prev) => [entry, ...prev]);
      setHasUnsavedChatForDiary(false);
      void loadToday();
      return true;
    } catch {
      return false;
    }
  };

  const advanceStoryChapter = async () => {
    const day = localDay(new Date());
    if (token) {
      try {
        const res = await api.storyReply(token, { day, language });
        setUser(res.user);
        setToday((prev) => (prev ? { ...prev, story: res.story } : prev));
        return;
      } catch {
        // fallback below
      }
    }
    if (user && user.storyLastDay !== day) {
      const nextCount = (user.storyChapter ?? 0) + 1;
      const nextUser = { ...user, storyChapter: nextCount, storyLastDay: day };
      setUser(nextUser);
      setToday((prev) =>
        prev
          ? {
              ...prev,
              story: storyOfDayFor(day, language, companionNameFor(nextUser, language), nextCount),
            }
          : prev,
      );
    }
  };

  const syncAfterLiveTurn = (savedConversationId?: string, planUpdated?: boolean) => {
    setHasUnsavedChatForDiary(true);
    void loadToday();
    if (planUpdated && token) {
      api
        .me(token)
        .then((res) => {
          setUser(res.user);
          if (Array.isArray(res.user.planItems)) {
            setPlanItems(res.user.planItems);
            AsyncStorage.setItem(
              STORAGE_KEYS.planItems,
              JSON.stringify(res.user.planItems),
            ).catch(() => undefined);
          }
          setPlanSyncTick((n) => n + 1);
        })
        .catch(() => undefined);
    }
    const targetConvId = savedConversationId ?? conversationRef.current?.id;
    if (token && targetConvId) {
      api
        .getMessages(token, targetConvId)
        .then((res) => {
          setConversation(res.conversation);
          setMessages(res.messages);
        })
        .catch(() => undefined);
    }
  };

  const transcribe = async (recording: Recording): Promise<string | null> => {
    if (!token || !voiceStatus?.canTranscribe) return null;
    try {
      const { text } = await api.transcribe(token, recording.base64, recording.mimeType, language);
      return text.trim() || null;
    } catch {
      return null;
    }
  };

  const speak = (text: string, voiceId?: string) => {
    const voice = voiceOptionFor(voiceId ?? user?.voiceId);
    const done = () => setSpeaking(false);
    setSpeaking(true);
    if (token && voiceStatus?.canSpeak) {
      api
        .speak(token, text, language, voice.id)
        .then(({ audio, mimeType }) => playAudio(audio, mimeType, done))
        .catch(() => speakOnDevice(text, voice, language, done));
    } else {
      speakOnDevice(text, voice, language, done);
    }
  };

  const setWeatherOn = async (on: boolean): Promise<boolean> => {
    const result = await setWeatherEnabled(on);
    setWeatherOnState(result);
    return result === on;
  };

  const toggleSpeakReplies = () => {
    const next = !speakReplies;
    setSpeakReplies(next);
    if (!next) {
      stopSpeaking();
      setSpeaking(false);
    }
    AsyncStorage.setItem(STORAGE_KEYS.speakReplies, next ? '1' : '0').catch(() => undefined);
  };

  useEffect(() => {
    if (!token) return;
    api.voiceStatus(token).then(setVoiceStatus).catch(() => setVoiceStatus(null));
  }, [token]);

  useEffect(() => {
    if (!user?.onboardingCompleted) return;
    if (!user.notificationsEnabled) {
      cancelCheckins().catch(() => undefined);
      return;
    }
    const name = companionNameFor(user, language);
    scheduleCheckins(user.checkinHour ?? 20, (day) =>
      checkinMessageFor({
        companionName: name,
        userName: user.displayName,
        memories,
        activity: day === today?.moment.day ? today.moment.activity : undefined,
        language,
        day,
      }),
    ).catch((err) => console.warn('[checkins] Could not schedule:', err));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    user?.onboardingCompleted,
    user?.notificationsEnabled,
    user?.checkinHour,
    user?.companionName,
    language,
    memories.length,
    today?.moment.day,
  ]);

  const openChatRef = useRef<() => Promise<void>>(async () => undefined);
  useEffect(() => onCheckinOpened(() => void openChatRef.current()), []);

  const openChat = async () => {
    if (!conversationRef.current) {
      if (token) {
        try {
          const { conversations } = await api.listConversations(token);
          const res =
            conversations.length > 0
              ? await api.getMessages(token, conversations[0].id)
              : await api.createConversation(token, language);
          setConversation(res.conversation);
          setMessages(res.messages);
        } catch {
          setMessages([greetingMessage(user, language)]);
        }
      } else if (messages.length === 0) {
        setMessages([greetingMessage(user, language)]);
      }
    }
    setScreen('chat');
  };

  const setAccessory = (id: SpiritAccessoryId) => {
    setAccessoryState(id);
    AsyncStorage.setItem(STORAGE_KEYS.accessory, id).catch(() => undefined);
    if (user) setUser({ ...user, accessoryId: id });
    if (token) {
      api.updateProfile(token, { accessoryId: id }).catch(() => undefined);
    }
  };

  const setSpiritColor = (id: SpiritColorId) => {
    setSpiritColorState(id);
    AsyncStorage.setItem(STORAGE_KEYS.spiritColor, id).catch(() => undefined);
    if (user) setUser({ ...user, spiritColor: id });
    if (token) {
      api.updateProfile(token, { spiritColor: id }).catch(() => undefined);
    }
  };

  const toggleValleyProp = (id: ValleyPropId) => {
    setPlacedProps((prev) => {
      const exists = prev.some((p) => p.id === id);
      const rule = VALLEY_PROPS.find((r) => r.id === id);
      const next = exists
        ? prev.filter((p) => p.id !== id)
        : [...prev, { id, slot: rule?.defaultSlot ?? prev.length % 5 }];
      AsyncStorage.setItem(STORAGE_KEYS.placedProps, JSON.stringify(next)).catch(() => undefined);
      if (user) setUser({ ...user, placedProps: next });
      if (token) {
        api.updateProfile(token, { placedProps: next }).catch(() => undefined);
      }
      return next;
    });
  };

  const commitPlanItems = (next: PlanItem[]) => {
    setPlanItems(next);
    AsyncStorage.setItem(STORAGE_KEYS.planItems, JSON.stringify(next)).catch(() => undefined);
    if (user) setUser({ ...user, planItems: next });
    setToday((prev) =>
      prev
        ? {
            ...prev,
            dimensions: computeVibeDimensions({
              archetype: user?.readingArchetype,
              stats: prev.stats,
              memories,
              planItems: next,
            }),
          }
        : prev,
    );
    if (token) {
      api
        .updateProfile(token, { planItems: next })
        .then(() => loadToday())
        .catch(() => undefined);
    }
  };

  const addPlanItem = (category: PlanCategory, title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    const item: PlanItem = {
      id: `plan_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      category,
      title: trimmed.slice(0, 140),
      done: false,
      createdAt: new Date().toISOString(),
    };
    commitPlanItems([item, ...planItems].slice(0, 50));
  };

  const togglePlanItem = (id: string) => {
    commitPlanItems(planItems.map((p) => (p.id === id ? { ...p, done: !p.done } : p)));
  };

  const deletePlanItem = (id: string) => {
    commitPlanItems(planItems.filter((p) => p.id !== id));
  };

  const clearLastPlantedMemory = () => setLastPlantedMemory(null);
  const clearQuotaError = () => setQuotaError(null);
  const clearChatError = () => setChatError(null);

  const sendChatMessage = async (
    text: string,
    image?: { base64: string; mimeType: string; dataUrl: string },
  ) => {
    const trimmed = text.trim() || (image ? COMPANION_STRINGS.photoMessageFallback[language] : '');
    if (!trimmed) return false;

    const conv = conversationRef.current;
    setSendingMessage(true);
    setQuotaError(null);
    setChatError(null);
    try {
      if (!token || !conv) {
        setChatError(COMPANION_STRINGS.serverUnreachable[language]);
        return false;
      }
      {
        try {
          const res = await api.sendMessage(
            token,
            conv.id,
            trimmed,
            language,
            image ? { base64: image.base64, mimeType: image.mimeType } : undefined,
          );
          const userMsgWithImage = image
            ? { ...res.userMessage, imageDataUrl: image.dataUrl }
            : res.userMessage;
          setMessages((prev) => [...prev, userMsgWithImage, res.assistantMessage]);
          setHasUnsavedChatForDiary(true);
          if (res.quota) setQuota(res.quota);
          if (res.createdMemories?.length) {
            setMemories((prev) => [...res.createdMemories, ...prev]);
            setLastPlantedMemory(res.createdMemories[0]);
          }
          if (Array.isArray(res.updatedPlanItems)) {
            setPlanItems(res.updatedPlanItems);
            AsyncStorage.setItem(
              STORAGE_KEYS.planItems,
              JSON.stringify(res.updatedPlanItems),
            ).catch(() => undefined);
            if (user) setUser({ ...user, planItems: res.updatedPlanItems });
            setPlanSyncTick((n) => n + 1);
          }
          void loadToday();
          if (speakReplies) speak(res.assistantMessage.content);
          return true;
        } catch (err) {
          if (err instanceof ApiError && err.status === 429) {
            try {
              const body = JSON.parse(err.message) as { quota?: UsageQuota };
              if (body.quota) setQuota(body.quota);
            } catch {
              // ignore
            }
            setQuotaError(COMPANION_STRINGS.dailyLimitReached[language]);
            return false;
          }
          setChatError(
            isUnreachable(err)
              ? COMPANION_STRINGS.serverUnreachable[language]
              : COMPANION_STRINGS.replyFailed[language].replace('{name}', companionName),
          );
          return false;
        }
      }

    } finally {
      setSendingMessage(false);
    }
  };

  const loadMemories = async () => {
    if (!token) return;
    try {
      const res = await api.listMemories(token, COMPANION.id);
      setMemories(res.memories);
    } catch {
      // ignore offline
    }
  };

  const addMemory = async (content: string) => {
    const trimmed = content.trim();
    if (!trimmed) return;
    if (token) {
      try {
        const res = await api.addMemory(token, COMPANION.id, trimmed);
        setMemories((prev) => [res.memory, ...prev]);
        void loadToday();
        return;
      } catch {
        // fallback
      }
    }
    const now = new Date().toISOString();
    setMemories((prev) => [
      {
        id: `local_mem_${Date.now()}`,
        userId: user?.id ?? 'local_user',
        characterId: COMPANION.id,
        category: 'note',
        content: trimmed,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
      ...prev,
    ]);
  };

  const updateMemory = async (id: string, content: string) => {
    const trimmed = content.trim();
    if (!trimmed) return;
    if (token) {
      try {
        const res = await api.updateMemory(token, id, trimmed);
        setMemories((prev) => prev.map((m) => (m.id === id ? res.memory : m)));
        return;
      } catch {
        // fallback
      }
    }
    setMemories((prev) =>
      prev.map((m) =>
        m.id === id ? { ...m, content: trimmed, updatedAt: new Date().toISOString() } : m,
      ),
    );
  };

  const deleteMemory = async (id: string) => {
    if (token) {
      await api.deleteMemory(token, id).catch(() => undefined);
    }
    setMemories((prev) => prev.filter((m) => m.id !== id));
  };

  const toggleMemoryPause = async () => {
    if (!user) return;
    const next = !user.memoryPaused;
    setUser({ ...user, memoryPaused: next });
    if (token) {
      await api.updateProfile(token, { memoryPaused: next }).catch(() => undefined);
    }
  };

  const reportMessage = async (messageId: string) => {
    if (token) {
      await api
        .submitReport(token, {
          conversationId: conversationRef.current?.id,
          messageId,
          reason: 'user_flagged_response',
        })
        .catch(() => undefined);
    }
  };

  openChatRef.current = openChat;

  const value = useMemo<AppContextValue>(
    () => ({
      booting,
      screen,
      setScreen,
      language,
      isRTL,
      strings,
      toggleLanguage,
      token,
      user,
      conversation,
      messages,
      memories,
      sendingMessage,
      lastPlantedMemory,
      clearLastPlantedMemory,
      accessory,
      setAccessory,
      spiritColor,
      setSpiritColor,
      placedProps,
      toggleValleyProp,
      planItems,
      addPlanItem,
      togglePlanItem,
      deletePlanItem,
      subscription,
      quota,
      quotaError,
      chatError,
      clearChatError,
      clearQuotaError,
      registerUser,
      loginUser,
      claimAccount,
      selectPlan,
      signOut,
      submitReading,
      completeOnboarding,
      openChat,
      sendChatMessage,
      loadMemories,
      addMemory,
      updateMemory,
      deleteMemory,
      toggleMemoryPause,
      reportMessage,
      companionName,
      saveCompanionSettings,
      today,
      loadToday,
      loadWeeklyRecap,
      completeRitual,
      journal,
      loadJournal,
      saveJournal,
      hasUnsavedChatForDiary,
      planSyncTick,
      advanceStoryChapter,
      syncAfterLiveTurn,
      voiceStatus,
      transcribe,
      speakReplies,
      toggleSpeakReplies,
      weatherOn,
      setWeatherOn,
      speaking,
      speak,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      today,
      journal,
      hasUnsavedChatForDiary,
      planSyncTick,
      voiceStatus,
      speakReplies,
      weatherOn,
      speaking,
      sendingMessage,
      lastPlantedMemory,
      accessory,
      spiritColor,
      placedProps,
      planItems,
      subscription,
      quota,
      quotaError,
      chatError,
      clearChatError,
      booting,
      screen,
      language,
      isRTL,
      strings,
      token,
      user,
      conversation,
      messages,
      memories,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
