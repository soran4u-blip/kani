import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ChatMessage,
  COMPANION_STRINGS,
  Conversation,
  JournalEntry,
  MemoryRecord,
  PlacedValleyProp,
  ReadingAnswers,
  SpiritAccessoryId,
  SpiritColorId,
  SupportedLanguage,
  COMPANION,
  VALLEY_PROPS,
  ValleyPropId,
  scoreReading,
  UI_STRINGS,
  UIStrings,
  UserProfile,
  checkinMessageFor,
  companionNameFor,
  dailyFallbackFor,
  earnedDecorations,
  greetingFor,
  nextDecoration,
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

const STORAGE_KEYS = {
  token: 'kac.token',
  user: 'kac.user',
  speakReplies: 'kac.speakReplies',
  accessory: 'kac.accessory',
  spiritColor: 'kac.spiritColor',
  placedProps: 'kac.placedProps',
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
  registerUser: (displayName: string) => Promise<void>;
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
  journal: JournalEntry[];
  loadJournal: () => Promise<void>;
  /** Writes a journal entry about the current conversation. False if it could not. */
  saveJournal: () => Promise<boolean>;
  voiceStatus: VoiceStatus | null;
  /** Turns a recording into text, or null when speech to text is not available. */
  transcribe: (recording: Recording) => Promise<string | null>;
  speakReplies: boolean;
  toggleSpeakReplies: () => void;
  /** True while the companion is speaking a reply aloud. */
  speaking: boolean;
  /** Speaks text in the chosen voice (server voice when available, else the phone's). */
  speak: (text: string, voiceId?: string) => void;
  openChat: () => Promise<void>;
  sendChatMessage: (
    text: string,
    image?: { base64: string; mimeType: string; dataUrl: string },
  ) => Promise<void>;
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
  const [today, setToday] = useState<TodayResponse | null>(null);
  const [journal, setJournal] = useState<JournalEntry[]>([]);
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus | null>(null);
  const [speakReplies, setSpeakReplies] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  // Refs let actions that run back to back (open chat, then send) see the latest values.
  const conversationRef = useRef<Conversation | null>(null);
  const setConversation = (conv: Conversation | null) => {
    conversationRef.current = conv;
    setConversationState(conv);
  };

  /** Updates the profile and keeps the copy saved on the device in step. */
  const setUser = (next: UserProfile) => {
    setUserState(next);
    if (token) {
      AsyncStorage.setItem(STORAGE_KEYS.user, JSON.stringify(next)).catch(() => undefined);
    }
  };

  // Restore a saved session at launch.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [[, savedToken], [, savedUser], [, savedSpeak], [, savedAccessory], [, savedColor], [, savedProps]] =
          await AsyncStorage.multiGet([
            STORAGE_KEYS.token,
            STORAGE_KEYS.user,
            STORAGE_KEYS.speakReplies,
            STORAGE_KEYS.accessory,
            STORAGE_KEYS.spiritColor,
            STORAGE_KEYS.placedProps,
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
        if (!savedToken) return;

        let restored: UserProfile | null = null;
        try {
          restored = (await api.me(savedToken)).user;
          await AsyncStorage.setItem(STORAGE_KEYS.user, JSON.stringify(restored));
        } catch (err) {
          if (err instanceof ApiError && (err.status === 401 || err.status === 404)) {
            // Token expired, or the account no longer exists on the server.
            await clearSession();
            return;
          }
          // Server unreachable: continue with the profile saved on the device.
          restored = savedUser ? (JSON.parse(savedUser) as UserProfile) : null;
        }
        if (!restored || cancelled) return;

        setToken(savedToken);
        setUserState(restored);
        setLanguage(restored.preferredLanguage);
        setScreen(homeScreenFor(restored));
        api
          .listMemories(savedToken, COMPANION.id)
          .then((res) => {
            if (!cancelled) setMemories(res.memories);
          })
          .catch(() => undefined);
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

  const registerUser = async (displayName: string) => {
    try {
      const res = await api.register({
        displayName,
        preferredLanguage: language,
        isAdultVerified: true,
        aiDisclosureAccepted: true,
      });
      setToken(res.token);
      setUserState(res.user);
      await saveSession(res.token, res.user).catch(() => undefined);
    } catch {
      setUserState({
        id: 'local_user',
        displayName,
        preferredLanguage: language,
        isAdultVerified: true,
        aiDisclosureAccepted: true,
        memoryPaused: false,
        notificationsEnabled: false,
        onboardingCompleted: false,
        checkinHour: 20,
        createdAt: new Date().toISOString(),
      });
    }
    setScreen('reading');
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

    // Offline preview (no account on the server): score on the device.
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
    // Check-ins count as on only when the phone allows notifications too.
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
    const day = localDay();
    if (token) {
      try {
        setToday(await api.today(token, day, language));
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
    setToday({
      moment: dailyFallbackFor(day, language),
      stats,
      earned: earnedDecorations(stats),
      next: nextDecoration(stats),
    });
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
      return true;
    } catch {
      return false;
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

  const toggleSpeakReplies = () => {
    const next = !speakReplies;
    setSpeakReplies(next);
    if (!next) {
      stopSpeaking();
      setSpeaking(false);
    }
    AsyncStorage.setItem(STORAGE_KEYS.speakReplies, next ? '1' : '0').catch(() => undefined);
  };

  // What the speech service can do, once signed in.
  useEffect(() => {
    if (!token) return;
    api.voiceStatus(token).then(setVoiceStatus).catch(() => setVoiceStatus(null));
  }, [token]);

  // Keep the next few check-ins scheduled with up-to-date text.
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

  // Tapping a check-in notification opens the chat.
  const openChatRef = useRef<() => Promise<void>>(async () => undefined);
  useEffect(() => onCheckinOpened(() => void openChatRef.current()), []);

  const openChat = async () => {
    if (!conversationRef.current) {
      if (token) {
        try {
          // Continue the most recent conversation, or start the first one.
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
  };

  const setSpiritColor = (id: SpiritColorId) => {
    setSpiritColorState(id);
    AsyncStorage.setItem(STORAGE_KEYS.spiritColor, id).catch(() => undefined);
  };

  const toggleValleyProp = (id: ValleyPropId) => {
    setPlacedProps((prev) => {
      const exists = prev.some((p) => p.id === id);
      const rule = VALLEY_PROPS.find((r) => r.id === id);
      const next = exists
        ? prev.filter((p) => p.id !== id)
        : [...prev, { id, slot: rule?.defaultSlot ?? prev.length % 5 }];
      AsyncStorage.setItem(STORAGE_KEYS.placedProps, JSON.stringify(next)).catch(() => undefined);
      return next;
    });
  };

  const clearLastPlantedMemory = () => setLastPlantedMemory(null);

  const sendChatMessage = async (
    text: string,
    image?: { base64: string; mimeType: string; dataUrl: string },
  ) => {
    const trimmed = text.trim() || (image ? COMPANION_STRINGS.photoMessageFallback[language] : '');
    if (!trimmed) return;

    const conv = conversationRef.current;
    setSendingMessage(true);
    try {
      if (token && conv) {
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
          if (res.createdMemories?.length) {
            setMemories((prev) => [...res.createdMemories, ...prev]);
            setLastPlantedMemory(res.createdMemories[0]);
          }
          if (speakReplies) speak(res.assistantMessage.content);
          return;
        } catch {
          // fallback below
        }
      }

      const now = new Date().toISOString();
      const userMsg: ChatMessage = {
        id: `local_u_${Date.now()}`,
        conversationId: 'local_conv',
        role: 'user',
        content: trimmed,
        ...(image ? { imageDataUrl: image.dataUrl } : {}),
        createdAt: now,
      };
      const replyText =
        language === 'ckb'
          ? `زۆر سوپاس بۆ هاوبەشیکردنت! لە دۆخی ئۆفلایندا من (${companionName}) گوێت لێ دەگرم.`
          : `Thank you for sharing! In offline preview mode, I (${companionName}) am listening.`;
      const aiMsg: ChatMessage = {
        id: `local_a_${Date.now() + 1}`,
        conversationId: 'local_conv',
        role: 'assistant',
        content: replyText,
        createdAt: now,
      };
      setMessages((prev) => [...prev, userMsg, aiMsg]);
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
      registerUser,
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
      journal,
      loadJournal,
      saveJournal,
      voiceStatus,
      transcribe,
      speakReplies,
      toggleSpeakReplies,
      speaking,
      speak,
    }),
    [
      today,
      journal,
      voiceStatus,
      speakReplies,
      speaking,
      sendingMessage,
      lastPlantedMemory,
      accessory,
      spiritColor,
      placedProps,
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
