import React, { useEffect, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  COMPANION,
  COMPANION_STRINGS,
  DAILY_QUEST_COPY,
  dailyQuestTitle,
  DECORATION_RULES,
  DailyQuestId,
  DecorationId,
  PROP_REACTIONS,
  SPIRIT_ACCESSORIES,
  SPIRIT_COLORS,
  SPIRIT_TAP_LINES,
  VALLEY_PROPS,
  VALLEY_STRINGS,
  Homecoming,
  buildValleyState,
  PlanItem,
  unlockedAccessories,
  valleyEnergyFor,
  vitalityForQuests,
} from '@kac/shared';
import { CompanionAvatar } from '../components/CompanionAvatar';
import { OfflineIndicator, PWAInstallButton } from '../components/PWAInstallBanner';
import { PlansModal } from '../components/PlansModal';
import { RitualModal } from '../components/RitualModal';
import { VibeCardModal } from '../components/VibeCardModal';
import { WeeklyRecapModal } from '../components/WeeklyRecapModal';
import { Valley } from '../components/valley/Valley';
import type { SpiritMood } from '../components/valley/palette';
import { useApp } from '../context/AppContext';
import { useLiveVoice } from '../services/liveVoice';
import { PickedPhoto, pickCompressedPhoto } from '../services/photo';
import { valleySoundscape } from '../services/soundscape';
import { useHoldToTalk } from '../services/voice';
import { colors, radii, spacing } from '../theme/tokens';

type VoiceState = 'off' | 'recording' | 'transcribing' | 'review';
type ShopTab = 'style' | 'colors' | 'props';

function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

export function WorldScreen() {
  const { width: viewportWidth, height: viewportHeight } = useWindowDimensions();
  const {
    screen,
    setScreen,
    token,
    user,
    language,
    isRTL,
    strings,
    toggleLanguage,
    conversation,
    memories,
    messages,
    openChat,
    sendChatMessage,
    sendingMessage,
    lastPlantedMemory,
    clearLastPlantedMemory,
    loadMemories,
    reportMessage,
    companionName,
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
    today,
    loadToday,
    loadWeeklyRecap,
    completeRitual,
    quota,
    quotaError,
    chatError,
    clearChatError,
    clearQuotaError,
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
    speaking,
  } = useApp();

  const now = useNow();
  const hold = useHoldToTalk();
  const live = useLiveVoice({
    token,
    language,
    conversationId: conversation?.id,
    onTurnSaved: syncAfterLiveTurn,
  });
  const { stop: stopLive } = live;
  const scrollRef = useRef<ScrollView>(null);
  const tapIdxRef = useRef(0);
  const prevBloomRef = useRef(false);

  const [draft, setDraft] = useState('');
  const [pendingPhoto, setPendingPhoto] = useState<PickedPhoto | null>(null);
  const [moodOverride, setMoodOverride] = useState<SpiritMood | null>(null);
  const [spiritPulseTick, setSpiritPulseTick] = useState(0);
  const [cameraMoved, setCameraMoved] = useState(false);
  const [cameraResetTick, setCameraResetTick] = useState(0);
  const [openMemoryId, setOpenMemoryId] = useState<string | null>(null);
  const [openDecoration, setOpenDecoration] = useState<DecorationId | null>(null);
  const [showStyleDrawer, setShowStyleDrawer] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [shopTab, setShopTab] = useState<ShopTab>('style');
  const [showVibeCard, setShowVibeCard] = useState(false);
  const [showPlansModal, setShowPlansModal] = useState(false);
  const [showRituals, setShowRituals] = useState(false);
  const [showWeeklyRecap, setShowWeeklyRecap] = useState(false);
  const [soundscapeOn, setSoundscapeOn] = useState(false);
  // Keep the landscape and Hawrê unobstructed on first entry; daily details stay one tap away.
  const [hideDailyCard, setHideDailyCard] = useState(true);
  const [dismissedDiaryPrompt, setDismissedDiaryPrompt] = useState(false);
  const [talkMode, setTalkMode] = useState(false);
  const [voiceMode, setVoiceMode] = useState<VoiceState>('off');
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [homecoming, setHomecoming] = useState<Homecoming | null>(null);
  const [relightTick, setRelightTick] = useState(0);
  const [reportedId, setReportedId] = useState<string | null>(null);
  const [journalState, setJournalState] = useState<'idle' | 'writing'>('idle');

  const s = COMPANION_STRINGS;
  const inChat = screen === 'chat';
  const viewMode = inChat ? (talkMode ? 'talk' : 'chat') : 'world';

  useEffect(() => {
    void loadToday();
    void loadJournal();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  useEffect(() => {
    if (!inChat) {
      setTalkMode(false);
      stopLive();
    }
  }, [inChat, stopLive]);

  useEffect(() => {
    if (!talkMode) {
      stopLive();
    }
  }, [talkMode, stopLive]);

  useEffect(() => {
    if (inChat && !talkMode) {
      const id = setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);
      return () => clearTimeout(id);
    }
  }, [inChat, talkMode, messages.length, sendingMessage]);

  useEffect(() => {
    if (!lastPlantedMemory) return;
    setMoodOverride('celebrate');
    const t = setTimeout(() => setMoodOverride(null), 2600);
    return () => clearTimeout(t);
  }, [lastPlantedMemory]);

  // The previous visit (null on the very first one), read once; this visit is saved.
  // Being away never costs anything: the valley only celebrates the return.
  const userId = user?.id;
  const [previousVisit, setPreviousVisit] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    if (!userId) return;
    const key = `kac.lastValleyVisit.${userId}`;
    let cancelled = false;
    (async () => {
      const last = await AsyncStorage.getItem(key).catch(() => null);
      await AsyncStorage.setItem(key, new Date().toISOString()).catch(() => undefined);
      if (!cancelled) setPreviousVisit(last);
    })();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const flash = (text: string) => {
    setNotice(text);
    setTimeout(() => setNotice((n) => (n === text ? null : n)), 3500);
  };

  const stats = useMemo(
    () =>
      today?.stats ?? {
        journalEntries: 0,
        visitDays: 1,
        goals: memories.filter((m) => m.isActive && m.category === 'goal').length,
        memories: memories.filter((m) => m.isActive).length,
      },
    [today?.stats, memories],
  );

  // Everything the valley shows comes from this one state.
  const valley = useMemo(
    () => buildValleyState({ memories, stats, lastVisitAt: previousVisit, now }),
    [memories, stats, previousVisit, now],
  );
  const { season, timeOfDay: time, newroz, objects, earned, next } = valley;
  const darkSky = time === 'night';

  // Celebrate a return once per visit, then let the card go.
  // The clock ticks every minute and rebuilds the state, so the timers live in
  // refs and are cleared only when the screen closes.
  const welcomedRef = useRef(false);
  const welcomeTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    const welcome = valley.homecoming;
    if (!welcome || welcomedRef.current) return;
    welcomedRef.current = true;
    setHomecoming(welcome);
    setMoodOverride('celebrate');
    if (welcome.relightLanterns) setRelightTick((n) => n + 1);
    welcomeTimers.current.push(
      setTimeout(() => setMoodOverride(null), 2600),
      setTimeout(() => setHomecoming(null), 9000),
    );
  }, [valley.homecoming]);
  useEffect(() => () => welcomeTimers.current.forEach(clearTimeout), []);
  const hasCampfire = useMemo(
    () => placedProps.some((p) => p.id === 'campfire'),
    [placedProps],
  );

  useEffect(() => {
    if (!soundscapeOn) return;
    valleySoundscape.update({ night: darkSky, hasCampfire });
  }, [soundscapeOn, darkSky, hasCampfire]);

  useEffect(() => {
    return () => {
      valleySoundscape.stop();
    };
  }, []);

  const toggleSoundscape = () => {
    if (soundscapeOn) {
      valleySoundscape.stop();
      setSoundscapeOn(false);
    } else {
      const ok = valleySoundscape.start({ night: darkSky, hasCampfire });
      if (ok) {
        setSoundscapeOn(true);
        valleySoundscape.playChime('spirit');
      }
    }
  };

  const quests = useMemo(() => today?.quests ?? [], [today?.quests]);
  const doneQuests = useMemo(() => quests.filter((q) => q.completed).length, [quests]);
  const totalQuests = quests.length || 3;
  const vitality = useMemo(() => vitalityForQuests(quests), [quests]);

  useEffect(() => {
    const fullBloom = quests.length > 0 && doneQuests === quests.length;
    if (fullBloom && !prevBloomRef.current) {
      setMoodOverride('celebrate');
      valleySoundscape.playChime('spirit');
      flash(s.valleyBloomedToast[language]);
      const t = setTimeout(() => setMoodOverride(null), 2600);
      prevBloomRef.current = true;
      return () => clearTimeout(t);
    }
    prevBloomRef.current = fullBloom;
  }, [doneQuests, quests.length, language, s.valleyBloomedToast]);

  useEffect(() => {
    if (hasUnsavedChatForDiary) setDismissedDiaryPrompt(false);
  }, [hasUnsavedChatForDiary]);

  useEffect(() => {
    if (planSyncTick > 0) {
      flash(s.autoPlanToast[language]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [planSyncTick]);

  const valleyEnergy = useMemo(() => valleyEnergyFor(stats), [stats]);
  const openMemory = objects.find((o) => o.memoryId === openMemoryId);
  const decorationRule = DECORATION_RULES.find((r) => r.id === openDecoration);

  const unlockedSet = useMemo(() => new Set(unlockedAccessories(stats)), [stats]);

  const spiritMood: SpiritMood =
    live.state === 'speaking'
      ? 'speaking'
      : live.state === 'listening'
        ? 'listening'
        : live.state === 'connecting'
          ? 'thinking'
          : voiceMode === 'recording' || voiceMode === 'transcribing'
            ? 'listening'
            : sendingMessage
              ? 'thinking'
              : speaking
                ? 'speaking'
                : moodOverride
                  ? moodOverride
                  : darkSky && !inChat
                    ? 'sleepy'
                    : 'idle';

  const focusTarget: [number, number, number] | null = openMemory
    ? [openMemory.x, 0.3, openMemory.z]
    : null;

  const bloomShort =
    quests.length > 0
      ? ` · ${s.valleyBloomLabel[language].replace('{done}', String(doneQuests)).replace('{total}', String(totalQuests))}`
      : '';
  const sceneMeta = `${VALLEY_STRINGS.seasons[season][language]} · ${VALLEY_STRINGS.times[time][language]}${newroz ? ` · ${VALLEY_STRINGS.newroz[language]}` : ''}${!inChat ? bloomShort : ''}`;

  const canTalk = Boolean(voiceStatus?.canTranscribe);
  const canLiveCall = Platform.OS === 'web' && Boolean(voiceStatus?.canLive);

  const handleOpenChat = async (startInTalk = false) => {
    setOpenMemoryId(null);
    setOpenDecoration(null);
    setShowStyleDrawer(false);
    setShowMoreMenu(false);
    setTalkMode(startInTalk);
    setMoodOverride('listening');
    setTimeout(() => setMoodOverride(null), 900);
    if (startInTalk && canLiveCall && !live.active) {
      void live.start();
    }
    await openChat();
  };

  const handlePickPhoto = async () => {
    const picked = await pickCompressedPhoto();
    if (!picked) return;
    setPendingPhoto(picked);
    if (!inChat) {
      await handleOpenChat(false);
    }
  };

  const handleQuestPress = (id: DailyQuestId) => {
    if (id === 'talk') void handleOpenChat(true);
    else if (id === 'ritual') handleOpenRituals();
    else void handleNotebook();
  };

  const handleChatSend = async (textOverride?: string) => {
    const content = (textOverride ?? draft.trim()).trim();
    const photo = textOverride ? null : pendingPhoto;
    if ((!content && !photo) || sendingMessage) return;
    setDraft('');
    if (!textOverride) setPendingPhoto(null);
    setVoiceTranscript('');
    const sent = await sendChatMessage(content, photo ?? undefined);
    if (!sent && !textOverride) {
      // Give the unsent text and photo back, so trying again is one tap.
      setDraft((current) => current || content);
      if (photo) setPendingPhoto((current) => current ?? photo);
    }
  };

  const handleOpenRituals = () => {
    setOpenMemoryId(null);
    setOpenDecoration(null);
    setShowStyleDrawer(false);
    setShowRituals(true);
  };

  const handleNotebook = async () => {
    await loadMemories();
    setScreen('notebook');
  };

  const handleSaveJournal = async () => {
    if (journalState === 'writing') return;
    if (!messages.some((m) => m.role === 'user')) {
      flash(s.journalNeedsChat[language]);
      return;
    }
    setJournalState('writing');
    const ok = await saveJournal();
    setJournalState('idle');
    flash(ok ? s.journalSaved[language] : s.journalSaveFailed[language]);
  };

  const handleToggleLiveCall = async () => {
    if (live.active) {
      live.stop();
      return;
    }
    if (!canLiveCall) {
      flash(s.liveUnavailable[language]);
      return;
    }
    const ok = await live.start();
    if (!ok) flash(s.micDenied[language]);
  };

  const handlePressIn = async () => {
    if (!canTalk) {
      flash(s.voiceUnavailable[language]);
      return;
    }
    const started = await hold.start();
    if (!started) flash(s.micDenied[language]);
    else if (hold.isHeld()) setVoiceMode('recording');
  };

  const handlePressOut = async () => {
    if (!canTalk) return;
    const recording = await hold.stop();
    if (!recording) {
      setVoiceMode('off');
      return;
    }
    setVoiceMode('transcribing');
    const text = await transcribe(recording);
    if (text) {
      setVoiceTranscript(text);
      setVoiceMode('review');
    } else {
      setVoiceMode('off');
      flash(s.voiceUnavailable[language]);
    }
  };

  const handleSendVoice = async () => {
    if (!voiceTranscript.trim()) return;
    setVoiceMode('off');
    if (!inChat) {
      await openChat();
    }
    await handleChatSend(voiceTranscript);
  };

  const handleReport = async (id: string) => {
    await reportMessage(id);
    setReportedId(id);
  };

  const lastAssistantMsg = [...messages].reverse().find((m) => m.role === 'assistant');

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Full-bleed persistent 3D Valley Stage */}
      <View style={StyleSheet.absoluteFill}>
        <Valley
          season={season}
          time={time}
          newroz={newroz}
          mood={spiritMood}
          accessory={accessory}
          spiritColor={spiritColor}
          mode={viewMode}
          focusTarget={focusTarget}
          objects={objects}
          decorations={earned}
          placedProps={placedProps}
          spiritPulseTick={spiritPulseTick}
          relightTick={relightTick}
          vitality={vitality}
          storyChapters={user?.storyChapter ?? today?.story?.unlockedCount ?? 0}
          getVoiceLevel={live.getVoiceLevel}
          resetTick={cameraResetTick}
          onCameraMoved={setCameraMoved}
          onSpiritPress={() => {
            setShowMoreMenu(false);
            setSpiritPulseTick((n) => n + 1);
            valleySoundscape.playChime('spirit');
            const idx = tapIdxRef.current % SPIRIT_TAP_LINES.length;
            tapIdxRef.current += 1;
            flash(SPIRIT_TAP_LINES[idx][language]);
          }}
          onObjectPress={(id) => {
            setShowMoreMenu(false);
            setShowStyleDrawer(false);
            setOpenDecoration(null);
            setOpenMemoryId(id);
          }}
          onDecorationPress={(id) => {
            setShowMoreMenu(false);
            setShowStyleDrawer(false);
            setOpenMemoryId(null);
            setOpenDecoration(id);
          }}
          onPropPress={(id) => {
            setShowMoreMenu(false);
            valleySoundscape.playChime('prop');
            flash(PROP_REACTIONS[id][language]);
          }}
          fallback={
            <View style={styles.fallback}>
              <CompanionAvatar
                size="hero"
                animateMode={
                  spiritMood === 'thinking' || spiritMood === 'sleepy' ? 'idle' : spiritMood
                }
              />
            </View>
          }
        />
      </View>

      {/* Clean 3-Zone Top Floating Navigation Bar */}
      <View style={[styles.topOverlay, isRTL && styles.rowRtl]} pointerEvents="box-none">
        <View
          style={[
            styles.topBar,
            darkSky && styles.topBarDark,
            isRTL && styles.rowRtl,
          ]}
        >
          <View style={[styles.brandZone, isRTL && styles.brandZoneRtl]}>
            {inChat ? (
              <TouchableOpacity
                style={styles.navBtn}
                onPress={() => {
                  live.stop();
                  setTalkMode(false);
                  setScreen('world');
                }}
              >
                <Text style={[styles.navBtnText, darkSky && styles.textOnDark]} numberOfLines={1}>
                  {s.valleyView[language]}
                </Text>
              </TouchableOpacity>
            ) : null}
            <View style={styles.brandTextWrap}>
              <Text
                style={[styles.brandName, darkSky && styles.textOnDark, isRTL && styles.rtlText]}
                numberOfLines={1}
              >
                {companionName}
              </Text>
              <Text
                style={[styles.metaLine, darkSky && styles.metaOnDark, isRTL && styles.rtlText]}
                numberOfLines={1}
              >
                {sceneMeta}
              </Text>
            </View>
          </View>

          <View style={[styles.navLinks, isRTL && styles.rowRtl]}>
            {!inChat ? (
              <>
                {Platform.OS === 'web' && (
                  <TouchableOpacity
                    style={styles.navIconBtn}
                    onPress={toggleSoundscape}
                    accessibilityRole="button"
                    accessibilityLabel={soundscapeOn ? s.soundscapeOn[language] : s.soundscapeOff[language]}
                    accessibilityState={{ checked: soundscapeOn }}
                  >
                    <Text style={[styles.navLinkText, darkSky && styles.textOnDark]}>
                      {soundscapeOn ? '🎵' : '🔇'}
                    </Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={[styles.moreBtn, darkSky && styles.moreBtnDark]}
                  onPress={() => setShowMoreMenu((v) => !v)}
                  accessibilityRole="button"
                  accessibilityLabel={s.moreMenu[language]}
                  accessibilityState={{ expanded: showMoreMenu }}
                >
                  <Text style={[styles.navLinkText, darkSky && styles.textOnDark]} numberOfLines={1}>
                    ☰ {s.moreMenu[language]}
                  </Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <TouchableOpacity
                  style={styles.navLink}
                  onPress={() => setTalkMode((t) => !t)}
                  accessibilityRole="button"
                  accessibilityLabel={talkMode ? s.exitTalkMode[language] : s.talkMode[language]}
                >
                  <Text style={[styles.navLinkText, darkSky && styles.textOnDark]} numberOfLines={1}>
                    {talkMode ? s.exitTalkMode[language] : s.talkMode[language]}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.navIconBtn} onPress={toggleSpeakReplies}>
                  <Text style={[styles.navLinkText, darkSky && styles.textOnDark]}>
                    {speakReplies ? '🔊' : '🔈'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.navLink} onPress={handleSaveJournal}>
                  <Text style={[styles.navLinkText, darkSky && styles.textOnDark]} numberOfLines={1}>
                    {journalState === 'writing'
                      ? s.journalWriting[language].replace('{name}', companionName)
                      : s.saveToJournal[language]}
                  </Text>
                </TouchableOpacity>
              </>
            )}

            <TouchableOpacity
              style={styles.langSwitch}
              onPress={toggleLanguage}
              accessibilityRole="button"
              accessibilityLabel={strings.switchLanguage}
            >
              <Text style={styles.langSwitchText} numberOfLines={1}>
                {strings.switchLanguage}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* More Menu Popover */}
      {showMoreMenu && !inChat && (
        <View style={styles.moreBackdrop} pointerEvents="box-none">
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setShowMoreMenu(false)}
          />
          <View style={[styles.morePopover, isRTL ? styles.morePopoverLeft : styles.morePopoverRight]}>
            <TouchableOpacity
              style={[styles.moreItem, isRTL && styles.rowRtl]}
              onPress={() => {
                setShowMoreMenu(false);
                void handleNotebook();
              }}
            >
              <Text style={styles.moreItemText} numberOfLines={1}>
                📓 {strings.worldOpenNotebook}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.moreItem, isRTL && styles.rowRtl]}
              onPress={() => {
                setShowMoreMenu(false);
                setScreen('journal');
              }}
            >
              <Text style={styles.moreItemText} numberOfLines={1}>
                ✍️ {s.journalTitle[language]}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.moreItem, isRTL && styles.rowRtl]}
              onPress={() => {
                setShowMoreMenu(false);
                handleOpenRituals();
              }}
            >
              <Text style={styles.moreItemText} numberOfLines={1}>
                🌿 {s.ritualsTitle[language]}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.moreItem, isRTL && styles.rowRtl]}
              onPress={() => {
                setShowMoreMenu(false);
                setShowPlansModal(true);
              }}
            >
              <Text style={styles.moreItemText} numberOfLines={1}>
                📋 {s.tabsTitle[language]}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.moreItem, isRTL && styles.rowRtl]}
              onPress={() => {
                setShowMoreMenu(false);
                setShowVibeCard(true);
              }}
            >
              <Text style={styles.moreItemText} numberOfLines={1}>
                ✨ {s.vibeCard[language]}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.moreItem, isRTL && styles.rowRtl]}
              onPress={() => {
                setShowMoreMenu(false);
                setShowWeeklyRecap(true);
              }}
            >
              <Text style={styles.moreItemText} numberOfLines={1}>
                🗓️ {s.weeklyRecap[language]}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.moreItem, isRTL && styles.rowRtl]}
              onPress={() => {
                setShowMoreMenu(false);
                setScreen('voice');
              }}
            >
              <Text style={styles.moreItemText} numberOfLines={1}>
                ⚙️ {s.settingsLink[language]}
              </Text>
            </TouchableOpacity>
            <View style={styles.morePwaWrap}>
              <PWAInstallButton language={language} />
            </View>
          </View>
        </View>
      )}

      {/* Smooth Camera Reset Chip when orbited/zoomed */}
      {cameraMoved && !inChat && (
        <View style={[styles.centerCamWrap, isRTL ? styles.centerCamLeft : styles.centerCamRight]}>
          <TouchableOpacity
            style={styles.centerCamBtn}
            onPress={() => setCameraResetTick((n) => n + 1)}
          >
            <Text style={styles.centerCamText} numberOfLines={1}>
              ⌖ {s.resetCamera[language]}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Companion Floating Speech Bubble */}
      {homecoming && !notice && (
        <View style={styles.noticeWrap} pointerEvents="box-none">
          <TouchableOpacity
            style={styles.noticeCard}
            activeOpacity={0.85}
            onPress={() => setHomecoming(null)}
            accessibilityRole="button"
            accessibilityLabel={`${homecoming.greeting[language]} ${homecoming.activity[language]}`}
            accessibilityHint={VALLEY_STRINGS.close[language]}
          >
            <Text style={[styles.noticeSpeaker, isRTL && styles.rtlText]}>{companionName}</Text>
            <Text style={[styles.noticeText, isRTL && styles.rtlText]}>{homecoming.greeting[language]}</Text>
            <Text style={[styles.noticeText, isRTL && styles.rtlText]}>{homecoming.activity[language]}</Text>
          </TouchableOpacity>
        </View>
      )}

      {notice && (
        <View style={styles.noticeWrap} pointerEvents="none">
          <View style={styles.noticeCard}>
            <Text style={[styles.noticeSpeaker, isRTL && styles.rtlText]}>{companionName}</Text>
            <Text style={[styles.noticeText, isRTL && styles.rtlText]}>{notice}</Text>
          </View>
        </View>
      )}

      <View style={styles.offlineWrap} pointerEvents="box-none">
        <OfflineIndicator language={language} />
      </View>

      {/* VALLEY MODE OVERLAYS */}
      {!inChat && (
        <View style={styles.hudContainer} pointerEvents="box-none">
          <View style={styles.hudInner} pointerEvents="box-none">
            {/* Memory inspection card */}
            {openMemory && (
              <View style={styles.floatCard}>
                <Text style={[styles.cardEyebrow, isRTL && styles.rtlText]}>
                  {VALLEY_STRINGS.memoryCardTitle[language]}
                </Text>
                <Text style={[styles.cardBody, isRTL && styles.rtlText]}>{openMemory.content}</Text>
                <View style={[styles.cardActions, isRTL && styles.rowRtl]}>
                  <TouchableOpacity onPress={handleNotebook}>
                    <Text style={styles.cardActionPrimary}>{strings.worldOpenNotebook}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => setOpenMemoryId(null)}>
                    <Text style={styles.cardActionMuted}>{VALLEY_STRINGS.close[language]}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Decoration inspection card */}
            {decorationRule && (
              <View style={styles.floatCard}>
                <Text style={[styles.cardEyebrow, isRTL && styles.rtlText]}>
                  {decorationRule.name[language]}
                </Text>
                <Text style={[styles.cardBody, isRTL && styles.rtlText]}>
                  {s.decorationEarned[language].replace('{how}', decorationRule.howEarned[language])}
                </Text>
                <View style={[styles.cardActions, isRTL && styles.rowRtl]}>
                  <View />
                  <TouchableOpacity onPress={() => setOpenDecoration(null)}>
                    <Text style={styles.cardActionMuted}>{VALLEY_STRINGS.close[language]}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* 3-Tab Style, Spirit Colors & Valley Props Shop Drawer */}
            {showStyleDrawer && (
              <View style={styles.floatCard}>
                <View style={[styles.cardActions, isRTL && styles.rowRtl]}>
                  <Text style={[styles.cardEyebrow, isRTL && styles.rtlText]}>
                    {s.accessoriesTitle[language].replace('{name}', companionName)} ·{' '}
                    {s.energyLabel[language].replace('{n}', String(valleyEnergy))}
                  </Text>
                  <TouchableOpacity onPress={() => setScreen('voice')}>
                    <Text style={styles.cardActionPrimary}>{s.settingsLink[language]}</Text>
                  </TouchableOpacity>
                </View>

                <View style={[styles.shopTabs, isRTL && styles.rowRtl]}>
                  {(
                    [
                      ['style', s.shopTabStyle[language]],
                      ['colors', s.shopTabColors[language]],
                      ['props', s.shopTabProps[language]],
                    ] as Array<[ShopTab, string]>
                  ).map(([id, label]) => (
                    <TouchableOpacity
                      key={id}
                      style={[styles.shopTab, shopTab === id && styles.shopTabActive]}
                      onPress={() => setShopTab(id)}
                    >
                      <Text
                        style={[styles.shopTabText, shopTab === id && styles.shopTabTextActive]}
                      >
                        {label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {shopTab === 'style' && (
                  <View style={[styles.accessoryRow, isRTL && styles.rowRtl]}>
                    {SPIRIT_ACCESSORIES.map((item) => {
                      const isUnlocked = unlockedSet.has(item.id);
                      const isActive = accessory === item.id;
                      return (
                        <TouchableOpacity
                          key={item.id}
                          style={[
                            styles.accessoryItem,
                            isActive && styles.accessoryItemActive,
                            !isUnlocked && styles.accessoryItemLocked,
                          ]}
                          onPress={() => {
                            if (isUnlocked) setAccessory(item.id);
                            else {
                              flash(
                                s.accessoryLocked[language].replace(
                                  '{how}',
                                  item.howUnlocked[language],
                                ),
                              );
                            }
                          }}
                        >
                          <Text
                            style={[
                              styles.accessoryName,
                              isActive && styles.accessoryNameActive,
                            ]}
                          >
                            {item.name[language]}
                          </Text>
                          {!isUnlocked && (
                            <Text style={styles.accessoryUnlock}>
                              {item.howUnlocked[language]}
                            </Text>
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}

                {shopTab === 'colors' && (
                  <View style={[styles.accessoryRow, isRTL && styles.rowRtl]}>
                    {SPIRIT_COLORS.map((item) => {
                      const isUnlocked = valleyEnergy >= item.energyCost;
                      const isActive = spiritColor === item.id;
                      return (
                        <TouchableOpacity
                          key={item.id}
                          style={[
                            styles.accessoryItem,
                            styles.colorItem,
                            isActive && styles.accessoryItemActive,
                            !isUnlocked && styles.accessoryItemLocked,
                          ]}
                          onPress={() => {
                            if (isUnlocked) setSpiritColor(item.id);
                            else {
                              flash(
                                s.needEnergy[language].replace('{n}', String(item.energyCost)),
                              );
                            }
                          }}
                        >
                          <View style={[styles.colorSwatch, { backgroundColor: item.body }]} />
                          <View>
                            <Text
                              style={[
                                styles.accessoryName,
                                isActive && styles.accessoryNameActive,
                              ]}
                            >
                              {item.name[language]}
                            </Text>
                            {!isUnlocked && (
                              <Text style={styles.accessoryUnlock}>
                                {item.energyCost} ⚡
                              </Text>
                            )}
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}

                {shopTab === 'props' && (
                  <View style={[styles.accessoryRow, isRTL && styles.rowRtl]}>
                    {VALLEY_PROPS.map((prop) => {
                      const isUnlocked = valleyEnergy >= prop.energyCost;
                      const isPlaced = placedProps.some((p) => p.id === prop.id);
                      return (
                        <TouchableOpacity
                          key={prop.id}
                          style={[
                            styles.accessoryItem,
                            isPlaced && styles.accessoryItemActive,
                            !isUnlocked && styles.accessoryItemLocked,
                          ]}
                          onPress={() => {
                            if (isUnlocked) toggleValleyProp(prop.id);
                            else {
                              flash(
                                s.needEnergy[language].replace('{n}', String(prop.energyCost)),
                              );
                            }
                          }}
                        >
                          <Text
                            style={[
                              styles.accessoryName,
                              isPlaced && styles.accessoryNameActive,
                            ]}
                          >
                            {prop.name[language]}
                          </Text>
                          <Text style={styles.accessoryUnlock}>
                            {!isUnlocked
                              ? `${prop.energyCost} ⚡`
                              : isPlaced
                                ? s.removeProp[language]
                                : s.placeProp[language]}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}

                <View style={[styles.cardActions, isRTL && styles.rowRtl]}>
                  <View />
                  <TouchableOpacity onPress={() => setShowStyleDrawer(false)}>
                    <Text style={styles.cardActionMuted}>{VALLEY_STRINGS.close[language]}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Post-Talk End-of-Conversation Diary Prompt */}
            {!openMemory &&
              !decorationRule &&
              !showStyleDrawer &&
              hasUnsavedChatForDiary &&
              !dismissedDiaryPrompt && (
                <View style={[styles.diaryPromptBanner, isRTL && styles.rowRtl]}>
                  <Text style={[styles.diaryPromptText, isRTL && styles.rtlText]}>
                    ✍️ {s.diaryAfterTalkPrompt[language]}
                  </Text>
                  <TouchableOpacity
                    style={styles.diaryPromptCta}
                    onPress={() => void handleSaveJournal()}
                    disabled={journalState === 'writing'}
                  >
                    <Text style={styles.diaryPromptCtaText} numberOfLines={1}>
                      {journalState === 'writing'
                        ? s.journalWriting[language].replace('{name}', companionName)
                        : s.diarySaveNow[language]}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.dismissBtn}
                    onPress={() => setDismissedDiaryPrompt(true)}
                  >
                    <Text style={styles.dismissText}>✕</Text>
                  </TouchableOpacity>
                </View>
              )}

            {/* Daily Quests & Valley Bloom Card */}
            {!openMemory && !decorationRule && !showStyleDrawer && !hideDailyCard && (
              <View style={styles.dailyFloat}>
                <View style={[styles.questHeader, isRTL && styles.rowRtl]}>
                  <Text style={[styles.cardEyebrow, isRTL && styles.rtlText]}>
                    {s.questsTitle[language]}
                  </Text>
                  <View style={[styles.questHeaderRight, isRTL && styles.rowRtl]}>
                    <Text style={styles.bloomStat}>
                      {s.valleyBloomLabel[language]
                        .replace('{done}', String(doneQuests))
                        .replace('{total}', String(totalQuests))}
                    </Text>
                    <TouchableOpacity
                      style={styles.dismissBtn}
                      onPress={() => setHideDailyCard(true)}
                      accessibilityLabel={VALLEY_STRINGS.close[language]}
                    >
                      <Text style={styles.dismissText}>▾</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.bloomTrack}>
                  <View
                    style={[
                      styles.bloomFill,
                      { width: `${Math.round(vitality * 100)}%` as `${number}%` },
                    ]}
                  />
                </View>

                {today && (
                  <TouchableOpacity onPress={handleOpenRituals}>
                    <Text style={[styles.dailyThought, isRTL && styles.rtlText]} numberOfLines={2}>
                      “{today.moment.line}”
                    </Text>
                  </TouchableOpacity>
                )}

                {today?.story && (
                  <View style={styles.storySection}>
                    <Text style={[styles.storyMeta, isRTL && styles.rtlText]} numberOfLines={1}>
                      {s.storyEyebrow[language].replace('{name}', companionName)}
                      {today.story.chapter && today.story.totalChapters
                        ? ` · ${s.storyChapterLabel[language]
                            .replace('{n}', String(today.story.chapter))
                            .replace('{total}', String(today.story.totalChapters))}`
                        : ''}
                      {today.story.keepsakeEmoji && today.story.keepsakeName
                        ? ` · ${today.story.keepsakeEmoji} ${today.story.keepsakeName}`
                        : ''}
                    </Text>
                    <Text style={[styles.storyBody, isRTL && styles.rtlText]} numberOfLines={2}>
                      {today.story.title}: {today.story.body}
                    </Text>
                    <View style={[styles.storyActions, isRTL && styles.rowRtl]}>
                      <TouchableOpacity
                        style={styles.storyActionBtn}
                        onPress={() => {
                          const story = today.story!;
                          const prompt =
                            language === 'ckb'
                              ? `چیرۆکەکەت زۆر سەرنجڕاکێش بوو («${story.title}»). ${story.question}`
                              : `Tell me more about your story "${story.title}" — ${story.question}`;
                          setTalkMode(false);
                          void advanceStoryChapter();
                          void openChat().then(() => sendChatMessage(prompt));
                        }}
                      >
                        <Text style={styles.cardActionPrimary} numberOfLines={1}>
                          📖 {s.storyReplyBtn[language]}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.storyActionBtn}
                        onPress={() => setShowPlansModal(true)}
                      >
                        <Text style={styles.cardActionPrimary} numberOfLines={1}>
                          📋 {s.tabsTitle[language]}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                <View style={styles.questList}>
                  {quests.map((q) => (
                    <TouchableOpacity
                      key={q.id}
                      style={[
                        styles.questRow,
                        q.completed && styles.questRowDone,
                        isRTL && styles.rowRtl,
                      ]}
                      onPress={() => handleQuestPress(q.id)}
                    >
                      <View style={[styles.questCheck, q.completed && styles.questCheckDone]}>
                        <Text style={[styles.questCheckText, q.completed && styles.questCheckTextDone]}>
                          {q.completed ? '✓' : ''}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.questTitle,
                          q.completed && styles.questTitleDone,
                          isRTL && styles.rtlText,
                        ]}
                        numberOfLines={1}
                      >
                        {q.title ?? dailyQuestTitle(q.id, language, companionName)}
                      </Text>
                      <Text style={styles.questReward}>
                        +{q.energyReward ?? DAILY_QUEST_COPY[q.id].reward} ⚡
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {!openMemory && !decorationRule && !showStyleDrawer && hideDailyCard && (
              <TouchableOpacity
                style={styles.questCollapsedBar}
                onPress={() => setHideDailyCard(false)}
              >
                <Text style={styles.questCollapsedText} numberOfLines={1}>
                  ✨ {s.questsTitle[language]} · {doneQuests}/{totalQuests} ▴
                </Text>
              </TouchableOpacity>
            )}

            {/* Voice-first bottom dock: Call, Chat, Style */}
            <View style={styles.bottomDock}>
              {next && (
                <Text
                  style={[styles.nextProgress, darkSky && styles.metaOnDark, isRTL && styles.rtlText]}
                  numberOfLines={1}
                >
                  {s.nextDecoration[language].replace('{item}', next.rule.name[language])} —{' '}
                  {next.rule.howEarned[language]} ({language === 'ckb' ? `${next.have} لە ${next.rule.needed}` : `${next.have} of ${next.rule.needed}`})
                </Text>
              )}

              <View style={[styles.thumbDock, isRTL && styles.rowRtl]}>
                {Platform.OS === 'web' && (
                  <TouchableOpacity
                    style={styles.thumbIconBtn}
                    onPress={() => void handlePickPhoto()}
                    accessibilityRole="button"
                    accessibilityLabel={s.attachPhoto[language]}
                  >
                    <Text style={styles.iconCircleText}>📷</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={styles.callOrbBtn}
                  onPress={() => void handleOpenChat(true)}
                  accessibilityRole="button"
                  accessibilityLabel={s.callCompanion[language]}
                >
                  <Text style={styles.callOrbText} numberOfLines={1}>
                    🎙️ {s.callCompanion[language]}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.thumbActionBtn}
                  onPress={() => void handleOpenChat(false)}
                  accessibilityRole="button"
                  accessibilityLabel={s.chatAction[language]}
                >
                  <Text style={styles.thumbActionText} numberOfLines={1}>
                    💬 {s.chatAction[language]}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.thumbActionBtn, showStyleDrawer && styles.thumbActionActive]}
                  onPress={() => {
                    setOpenMemoryId(null);
                    setOpenDecoration(null);
                    setShowStyleDrawer((v) => !v);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={s.styleAction[language]}
                  accessibilityState={{ expanded: showStyleDrawer }}
                >
                  <Text
                    style={[
                      styles.thumbActionText,
                      showStyleDrawer && styles.thumbActionTextActive,
                    ]}
                    numberOfLines={1}
                  >
                    ✨ {s.styleAction[language]}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      )}

      {/* CHAT MODE OVERLAY (Seamless over upper 3D Hawrê stage) */}
      {inChat && !talkMode && (
        <View
          style={[
            styles.chatOverlay,
            { top: viewportHeight < 720 ? '32%' : viewportWidth < 390 ? '36%' : '40%' },
          ]}
          pointerEvents="box-none"
        >
          <View style={styles.chatSheet}>
            {chatError && (
              <View style={[styles.quotaBanner, isRTL && styles.rowRtl]}>
                <Text style={[styles.quotaBannerText, isRTL && styles.rtlText]}>{chatError}</Text>
                <TouchableOpacity
                  style={styles.quotaUpgradeBtn}
                  onPress={clearChatError}
                  accessibilityLabel={language === 'ckb' ? 'داخستن' : 'Dismiss'}
                >
                  <Text style={styles.quotaUpgradeText}>{language === 'ckb' ? 'باشە' : 'OK'}</Text>
                </TouchableOpacity>
              </View>
            )}
            {(quotaError || (quota && quota.usedToday >= quota.dailyLimit)) && (
              <View style={[styles.quotaBanner, isRTL && styles.rowRtl]}>
                <Text style={[styles.quotaBannerText, isRTL && styles.rtlText]}>
                  {quotaError ?? s.dailyLimitReached[language]}
                </Text>
                <TouchableOpacity
                  style={styles.quotaUpgradeBtn}
                  onPress={() => {
                    clearQuotaError();
                    setScreen('paywall');
                  }}
                >
                  <Text style={styles.quotaUpgradeText}>{s.selectPlan[language]}</Text>
                </TouchableOpacity>
              </View>
            )}

            {lastPlantedMemory && (
              <TouchableOpacity
                style={[styles.plantedBanner, isRTL && styles.rowRtl]}
                onPress={() => {
                  clearLastPlantedMemory();
                  void handleNotebook();
                }}
              >
                <Text style={[styles.plantedText, isRTL && styles.rtlText]} numberOfLines={2}>
                  🌱{' '}
                  {s.plantedMemory[language].replace('{content}', lastPlantedMemory.content)}
                </Text>
                <TouchableOpacity onPress={clearLastPlantedMemory}>
                  <Text style={styles.plantedClose}>✕</Text>
                </TouchableOpacity>
              </TouchableOpacity>
            )}

            <ScrollView
              ref={scrollRef}
              style={styles.chatScroll}
              contentContainerStyle={styles.chatMessages}
              keyboardShouldPersistTaps="handled"
            >
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <View
                    key={msg.id}
                    style={[
                      styles.bubble,
                      isUser ? styles.userBubble : styles.aiBubble,
                      isUser
                        ? isRTL
                          ? styles.alignStart
                          : styles.alignEnd
                        : isRTL
                          ? styles.alignEnd
                          : styles.alignStart,
                    ]}
                  >
                    {msg.imageDataUrl && (
                      <Image
                        source={{ uri: msg.imageDataUrl }}
                        style={styles.chatImage}
                        resizeMode="cover"
                      />
                    )}
                    <Text
                      style={[
                        styles.bubbleText,
                        isUser ? styles.userText : styles.aiText,
                        isRTL && styles.rtlText,
                      ]}
                    >
                      {msg.content}
                    </Text>
                    {!isUser && (
                      <TouchableOpacity
                        style={styles.reportBtn}
                        onPress={() => handleReport(msg.id)}
                      >
                        <Text style={styles.reportText}>
                          {reportedId === msg.id ? strings.chatReportedToast : strings.chatReportButton}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                );
              })}

              {sendingMessage && (
                <View
                  style={[
                    styles.bubble,
                    styles.aiBubble,
                    isRTL ? styles.alignEnd : styles.alignStart,
                  ]}
                >
                  <Text style={[styles.thinkingText, isRTL && styles.rtlText]}>
                    {s.thinking[language].replace('{name}', companionName)}
                  </Text>
                </View>
              )}

              {messages.length <= 2 && (
                <View style={styles.topicsWrap}>
                  <Text style={[styles.topicsTitle, isRTL && styles.rtlText]}>
                    {strings.chatSuggestedTitle}
                  </Text>
                  <View style={[styles.topicsRow, isRTL && styles.rowRtl]}>
                    {COMPANION.suggestedTopics.map((topic, idx) => (
                      <TouchableOpacity
                        key={idx}
                        style={styles.topicChip}
                        onPress={() => void handleChatSend(topic[language])}
                      >
                        <Text style={[styles.topicText, isRTL && styles.rtlText]}>
                          {topic[language]}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}
            </ScrollView>

            {pendingPhoto && (
              <View style={[styles.photoPreviewBar, isRTL && styles.rowRtl]}>
                <Image source={{ uri: pendingPhoto.dataUrl }} style={styles.photoThumb} />
                <Text style={styles.photoPreviewText}>{s.photoAttached[language]}</Text>
                <TouchableOpacity onPress={() => setPendingPhoto(null)}>
                  <Text style={styles.cardActionMuted}>{s.removePhoto[language]}</Text>
                </TouchableOpacity>
              </View>
            )}

            {voiceMode === 'review' && (
              <View style={styles.voiceReview}>
                <Text style={[styles.cardEyebrow, isRTL && styles.rtlText]}>
                  {strings.voiceTranscript}
                </Text>
                <TextInput
                  value={voiceTranscript}
                  onChangeText={setVoiceTranscript}
                  placeholder={strings.voicePlaceholder}
                  placeholderTextColor={colors.textMuted}
                  style={[styles.voiceReviewInput, isRTL && styles.rtlInput]}
                />
                <View style={[styles.cardActions, isRTL && styles.rowRtl]}>
                  <TouchableOpacity
                    onPress={() => {
                      setVoiceMode('off');
                      setVoiceTranscript('');
                    }}
                  >
                    <Text style={styles.cardActionMuted}>
                      {language === 'ckb' ? 'هەڵوەشاندنەوە' : 'Cancel'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.sendPill}
                    onPress={handleSendVoice}
                    disabled={!voiceTranscript.trim()}
                  >
                    <Text style={styles.sendPillText}>{strings.chatSend}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            <View style={[styles.composerBar, isRTL && styles.rowRtl]}>
              {Platform.OS === 'web' && (
                <TouchableOpacity
                  style={styles.iconCircle}
                  onPress={() => void handlePickPhoto()}
                  accessibilityLabel={s.attachPhoto[language]}
                >
                  <Text style={styles.iconCircleText}>📷</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={[
                  styles.iconCircle,
                  voiceMode !== 'off' && styles.iconCircleActive,
                  !canTalk && styles.iconCircleMuted,
                ]}
                onPressIn={handlePressIn}
                onPressOut={handlePressOut}
                accessibilityLabel={s.holdToTalk[language]}
              >
                <Text style={styles.iconCircleText}>
                  {voiceMode === 'recording' ? '👂' : voiceMode === 'transcribing' ? '…' : '🎙️'}
                </Text>
              </TouchableOpacity>

              <TextInput
                value={draft}
                onChangeText={setDraft}
                placeholder={
                  voiceMode === 'recording'
                    ? s.releaseToSend[language]
                    : voiceMode === 'transcribing'
                      ? s.transcribing[language]
                      : strings.chatPlaceholder
                }
                placeholderTextColor={colors.textMuted}
                style={[styles.composerInput, isRTL && styles.rtlInput]}
                onSubmitEditing={() => void handleChatSend()}
              />

              <TouchableOpacity
                style={[
                  styles.sendPill,
                  ((!draft.trim() && !pendingPhoto) || sendingMessage) && styles.sendDisabled,
                ]}
                disabled={(!draft.trim() && !pendingPhoto) || sendingMessage}
                onPress={() => void handleChatSend()}
              >
                <Text style={styles.sendPillText}>{strings.chatSend}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* AMBIENT VOICE / LIVE CALL TALK MODE OVERLAY */}
      {inChat && talkMode && (
        <View style={styles.talkOverlay} pointerEvents="box-none">
          <View style={styles.talkPanel}>
            {(live.active ? live.assistantTranscript || live.userTranscript : lastAssistantMsg?.content) && (
              <View style={styles.talkCaptionCard}>
                {live.active && live.userTranscript ? (
                  <Text style={[styles.liveUserCaption, isRTL && styles.rtlText]}>
                    {live.userTranscript}
                  </Text>
                ) : null}
                <Text style={[styles.talkCaption, isRTL && styles.rtlText]}>
                  {live.active
                    ? live.assistantTranscript ||
                      (live.state === 'connecting'
                        ? s.liveConnecting[language]
                        : s.liveListening[language].replace('{name}', companionName))
                    : lastAssistantMsg?.content}
                </Text>
              </View>
            )}

            {voiceMode === 'review' ? (
              <View style={styles.voiceReview}>
                <TextInput
                  value={voiceTranscript}
                  onChangeText={setVoiceTranscript}
                  style={[styles.voiceReviewInput, isRTL && styles.rtlInput]}
                />
                <View style={[styles.cardActions, isRTL && styles.rowRtl]}>
                  <TouchableOpacity
                    onPress={() => {
                      setVoiceMode('off');
                      setVoiceTranscript('');
                    }}
                  >
                    <Text style={styles.cardActionMuted}>
                      {language === 'ckb' ? 'هەڵوەشاندنەوە' : 'Cancel'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.sendPill} onPress={handleSendVoice}>
                    <Text style={styles.sendPillText}>{strings.chatSend}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.talkControls}>
                <View style={styles.talkBtnRow}>
                  {canLiveCall && (
                    <TouchableOpacity
                      style={[styles.liveBtn, live.active && styles.liveBtnActive]}
                      onPress={() => void handleToggleLiveCall()}
                    >
                      <Text style={styles.liveBtnText}>
                        {live.active ? s.endCall[language] : `✨ ${s.liveCall[language]}`}
                      </Text>
                    </TouchableOpacity>
                  )}
                  {!live.active && (
                    <TouchableOpacity
                      style={[
                        styles.talkOrb,
                        voiceMode === 'recording' && styles.talkOrbActive,
                        !canTalk && styles.iconCircleMuted,
                      ]}
                      onPressIn={handlePressIn}
                      onPressOut={handlePressOut}
                    >
                      <Text style={styles.talkOrbIcon}>
                        {voiceMode === 'recording'
                          ? '👂'
                          : sendingMessage
                            ? '✨'
                            : '🎙️'}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
                <Text style={[styles.talkHint, darkSky && styles.textOnDark]}>
                  {live.active
                    ? live.state === 'speaking'
                      ? s.liveSpeaking[language].replace('{name}', companionName)
                      : live.state === 'connecting'
                        ? s.liveConnecting[language]
                        : s.liveListening[language].replace('{name}', companionName)
                    : voiceMode === 'recording'
                      ? s.releaseToSend[language]
                      : sendingMessage
                        ? s.thinking[language].replace('{name}', companionName)
                        : canTalk
                          ? s.holdToTalk[language]
                          : s.voiceUnavailable[language]}
                </Text>
              </View>
            )}
          </View>
        </View>
      )}

      <VibeCardModal
        visible={showVibeCard}
        onClose={() => setShowVibeCard(false)}
        companionName={companionName}
        userName={user?.displayName ?? ''}
        archetypeId={user?.readingArchetype}
        accessory={accessory}
        spiritColor={spiritColor}
        language={language}
        today={today}
        memories={memories}
        planItems={planItems}
      />

      <PlansModal
        visible={showPlansModal}
        onClose={() => setShowPlansModal(false)}
        language={language}
        companionName={companionName}
        items={planItems}
        onAdd={addPlanItem}
        onToggle={togglePlanItem}
        onDelete={deletePlanItem}
        onDiscuss={(item: PlanItem) => {
          setShowPlansModal(false);
          const prompt =
            language === 'ckb'
              ? `دەتوانین پێکەوە باسی ئەمە بکەین: «${item.title}»؟`
              : `Can we talk through my ${item.category}: "${item.title}"?`;
          setTalkMode(false);
          void openChat().then(() => sendChatMessage(prompt));
        }}
      />

      <RitualModal
        visible={showRituals}
        onClose={() => setShowRituals(false)}
        language={language}
        companionName={companionName}
        onMoodChange={setMoodOverride}
        onCompleteRitual={completeRitual}
        onOpenChatPrompt={(prompt) => {
          setTalkMode(false);
          void openChat().then(() => sendChatMessage(prompt));
        }}
      />

      <WeeklyRecapModal
        visible={showWeeklyRecap}
        onClose={() => setShowWeeklyRecap(false)}
        language={language}
        companionName={companionName}
        loadRecap={loadWeeklyRecap}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  fallback: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topOverlay: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.md,
    right: spacing.md,
    alignItems: 'center',
    zIndex: 20,
  },
  topBar: {
    width: '100%',
    maxWidth: 960,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surfaceGlass,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: 'rgba(226, 216, 200, 0.85)',
    shadowColor: '#1D332B',
    shadowOpacity: 0.1,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    gap: spacing.xs,
  },
  topBarDark: {
    backgroundColor: colors.surfaceGlassNight,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  rowRtl: { flexDirection: 'row-reverse' },
  brandZone: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexShrink: 1, minWidth: 0 },
  brandZoneRtl: { flexDirection: 'row-reverse' },
  brandTextWrap: { flexShrink: 1, minWidth: 0 },
  brandName: { fontSize: 17, fontWeight: '700', color: colors.text },
  metaLine: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 1,
    fontVariant: ['tabular-nums'],
  },
  metaOnDark: { color: 'rgba(241, 245, 249, 0.78)' },
  textOnDark: { color: '#F8FAFC' },
  navLinks: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flexShrink: 0 },
  navBtn: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radii.sm,
    backgroundColor: 'rgba(43, 102, 85, 0.12)',
  },
  navBtnText: { fontSize: 13, fontWeight: '700', color: colors.primary },
  navLink: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 8 },
  navIconBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.sm,
  },
  moreBtn: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 10,
    borderRadius: radii.sm,
    backgroundColor: 'rgba(0,0,0,0.04)',
  },
  moreBtnDark: { backgroundColor: 'rgba(255,255,255,0.1)' },
  navLinkText: { fontSize: 13, fontWeight: '600', color: colors.text },
  langSwitch: {
    minHeight: 40,
    justifyContent: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  langSwitchText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  rtlText: { textAlign: 'right', writingDirection: 'rtl' },
  rtlInput: { textAlign: 'right', writingDirection: 'rtl' },
  moreBackdrop: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 35,
  },
  morePopover: {
    position: 'absolute',
    top: 68,
    minWidth: 210,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xs,
    gap: 2,
    shadowColor: '#000',
    shadowOpacity: 0.14,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  morePopoverRight: { right: spacing.md },
  morePopoverLeft: { left: spacing.md },
  moreItem: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    borderRadius: radii.sm,
  },
  moreItemText: { fontSize: 14, fontWeight: '600', color: colors.text },
  morePwaWrap: { paddingHorizontal: spacing.xs, paddingTop: 4 },
  centerCamWrap: {
    position: 'absolute',
    top: 72,
    zIndex: 18,
  },
  centerCamRight: { right: spacing.md },
  centerCamLeft: { left: spacing.md },
  centerCamBtn: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceGlass,
    borderWidth: 1,
    borderColor: colors.border,
  },
  centerCamText: { fontSize: 12, fontWeight: '700', color: colors.text },
  noticeWrap: {
    position: 'absolute',
    top: 76,
    left: spacing.md,
    right: spacing.md,
    alignItems: 'center',
    zIndex: 30,
  },
  noticeCard: {
    maxWidth: 420,
    backgroundColor: '#FFFDF7',
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.gold,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    gap: 2,
  },
  noticeSpeaker: { fontSize: 11, fontWeight: '800', color: colors.primary },
  noticeText: { fontSize: 14, fontWeight: '600', color: colors.text, lineHeight: 20 },
  offlineWrap: {
    position: 'absolute',
    top: 72,
    left: spacing.md,
    right: spacing.md,
    alignItems: 'center',
    zIndex: 25,
  },
  quotaBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FEF2F2',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    gap: 8,
  },
  quotaBannerText: { flex: 1, fontSize: 12, fontWeight: '700', color: colors.danger },
  quotaUpgradeBtn: {
    minHeight: 36,
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingHorizontal: 12,
  },
  quotaUpgradeText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },

  // Valley HUD
  hudContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: spacing.md,
    alignItems: 'center',
    paddingHorizontal: spacing.md,
  },
  hudInner: {
    width: '100%',
    maxWidth: 680,
    gap: spacing.sm,
  },
  floatCard: {
    backgroundColor: colors.surfaceGlass,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 8,
  },
  cardEyebrow: { fontSize: 12, fontWeight: '700', color: colors.secondary },
  cardBody: { fontSize: 15, color: colors.text, lineHeight: 22 },
  cardActions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 },
  cardActionPrimary: { fontSize: 13, fontWeight: '700', color: colors.primary },
  cardActionMuted: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  shopTabs: { flexDirection: 'row', gap: 6, marginTop: 2 },
  shopTab: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceSoft,
    borderWidth: 1,
    borderColor: colors.border,
  },
  shopTabActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  shopTabText: { fontSize: 12, fontWeight: '700', color: colors.text },
  shopTabTextActive: { color: '#FFFFFF' },
  accessoryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  accessoryItem: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  colorItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  colorSwatch: { width: 18, height: 18, borderRadius: 9, borderWidth: 1, borderColor: 'rgba(0,0,0,0.15)' },
  accessoryItemActive: { borderColor: colors.primary, backgroundColor: '#E5F1EB' },
  accessoryItemLocked: { opacity: 0.65 },
  accessoryName: { fontSize: 13, fontWeight: '700', color: colors.text },
  accessoryNameActive: { color: colors.primary },
  accessoryUnlock: { fontSize: 11, color: colors.textMuted, marginTop: 2 },

  diaryPromptBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EDF6F0',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: '#9DC4AD',
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    gap: spacing.sm,
  },
  diaryPromptText: { flex: 1, fontSize: 13, fontWeight: '700', color: colors.text },
  diaryPromptCta: {
    minHeight: 38,
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  diaryPromptCtaText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },

  dailyFloat: {
    backgroundColor: colors.surfaceGlass,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: 'rgba(223, 177, 88, 0.7)',
    padding: spacing.sm + 2,
    gap: 8,
  },
  questHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  questHeaderRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  bloomStat: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
    fontVariant: ['tabular-nums'],
  },
  bloomTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(43, 102, 85, 0.14)',
    overflow: 'hidden',
  },
  bloomFill: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: colors.gold,
  },
  dailyThought: { fontSize: 13, color: colors.textMuted, fontStyle: 'italic', lineHeight: 18 },
  storySection: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(43, 102, 85, 0.14)',
    paddingTop: 6,
    gap: 3,
  },
  storyMeta: { fontSize: 11, fontWeight: '700', color: colors.secondary },
  storyBody: { fontSize: 12, color: colors.text, lineHeight: 17 },
  storyActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  storyActionBtn: {
    minHeight: 44,
    justifyContent: 'center',
  },
  questList: { gap: 4 },
  questRow: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radii.sm,
    backgroundColor: 'rgba(255,255,255,0.65)',
    borderWidth: 1,
    borderColor: colors.border,
  },
  questRowDone: {
    backgroundColor: 'rgba(230, 242, 234, 0.75)',
    borderColor: '#9DC4AD',
  },
  questCheck: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  questCheckDone: { backgroundColor: colors.primary, borderColor: colors.primary },
  questCheckText: { fontSize: 12, fontWeight: '800', color: colors.textMuted },
  questCheckTextDone: { color: '#FFFFFF' },
  questTitle: { flex: 1, fontSize: 13, fontWeight: '600', color: colors.text },
  questTitleDone: { color: colors.textMuted, textDecorationLine: 'line-through' },
  questReward: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.secondary,
    fontVariant: ['tabular-nums'],
  },
  questCollapsedBar: {
    alignSelf: 'center',
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceGlass,
    borderWidth: 1,
    borderColor: 'rgba(223, 177, 88, 0.7)',
  },
  questCollapsedText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  dismissBtn: { padding: 4 },
  dismissText: { fontSize: 13, color: colors.textMuted, fontWeight: '700' },

  bottomDock: { gap: 6 },
  nextProgress: { fontSize: 12, color: colors.text, textAlign: 'center', fontWeight: '600' },
  thumbDock: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceGlass,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 6,
    gap: 8,
    shadowColor: '#1D332B',
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 7 },
    elevation: 5,
  },
  thumbIconBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  callOrbBtn: {
    flex: 1.4,
    minHeight: 50,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    borderWidth: 2,
    borderColor: 'rgba(223, 177, 88, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  callOrbText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  thumbActionBtn: {
    flex: 1,
    minHeight: 48,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  thumbActionActive: { borderColor: colors.primary, backgroundColor: '#E5F1EB' },
  thumbActionText: { fontSize: 13, fontWeight: '700', color: colors.text },
  thumbActionTextActive: { color: colors.primary },
  composerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceGlass,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 6,
    gap: 8,
  },
  composerInput: {
    flex: 1,
    minHeight: 40,
    paddingHorizontal: 10,
    fontSize: 15,
    color: colors.text,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircleActive: { borderColor: colors.primary, backgroundColor: '#E5F1EB' },
  iconCircleMuted: { opacity: 0.55 },
  iconCircleText: { fontSize: 18 },
  sendPill: {
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingHorizontal: 16,
    paddingVertical: 10,
    minHeight: 40,
    justifyContent: 'center',
  },
  sendDisabled: { opacity: 0.45 },
  sendPillText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },

  // Seamless Chat Sheet over 3D Valley
  chatOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    top: '40%',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingBottom: spacing.sm,
  },
  chatSheet: {
    flex: 1,
    width: '100%',
    maxWidth: 720,
    backgroundColor: colors.surfaceGlass,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    padding: spacing.sm,
    gap: spacing.xs,
  },
  plantedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#E6F2EA',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: '#9DC4AD',
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    gap: 8,
  },
  plantedText: { flex: 1, fontSize: 13, fontWeight: '600', color: colors.primary },
  plantedClose: { fontSize: 13, fontWeight: '700', color: colors.textMuted },
  chatScroll: { flex: 1 },
  chatMessages: { padding: spacing.xs, gap: spacing.sm },
  bubble: {
    maxWidth: '84%',
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
    borderRadius: radii.lg,
    gap: 6,
  },
  chatImage: {
    width: 210,
    height: 160,
    borderRadius: radii.md,
  },
  userBubble: { backgroundColor: colors.userBubble },
  aiBubble: {
    backgroundColor: colors.aiBubble,
    borderWidth: 1,
    borderColor: colors.border,
  },
  alignEnd: { alignSelf: 'flex-end' },
  alignStart: { alignSelf: 'flex-start' },
  bubbleText: { fontSize: 15, lineHeight: 22 },
  userText: { color: '#FFFFFF' },
  aiText: { color: colors.text },
  thinkingText: { fontSize: 13, color: colors.textMuted, fontStyle: 'italic' },
  reportBtn: { alignSelf: 'flex-end', marginTop: 2 },
  reportText: { fontSize: 11, color: colors.textMuted },
  topicsWrap: { marginTop: spacing.sm, gap: 6 },
  topicsTitle: { fontSize: 12, fontWeight: '700', color: colors.textMuted },
  topicsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  topicChip: {
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  topicText: { fontSize: 13, color: colors.text, fontWeight: '600' },
  photoPreviewBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 8,
  },
  photoThumb: { width: 42, height: 42, borderRadius: radii.sm },
  photoPreviewText: { flex: 1, fontSize: 13, fontWeight: '600', color: colors.text },
  voiceReview: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
    gap: 8,
  },
  voiceReviewInput: {
    backgroundColor: colors.bg,
    borderRadius: radii.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 14,
    color: colors.text,
  },

  // Talk Mode
  talkOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: spacing.lg,
    alignItems: 'center',
    paddingHorizontal: spacing.md,
  },
  talkPanel: {
    width: '100%',
    maxWidth: 540,
    gap: spacing.md,
    alignItems: 'center',
  },
  talkCaptionCard: {
    width: '100%',
    backgroundColor: colors.surfaceGlass,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 6,
  },
  liveUserCaption: { fontSize: 13, color: colors.textMuted, textAlign: 'center' },
  talkCaption: { fontSize: 15, color: colors.text, lineHeight: 23, textAlign: 'center' },
  talkControls: { alignItems: 'center', gap: 10 },
  talkBtnRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  liveBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingHorizontal: 22,
    paddingVertical: 14,
    minHeight: 52,
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.75)',
  },
  liveBtnActive: { backgroundColor: '#C45338' },
  liveBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  talkOrb: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.8)',
  },
  talkOrbActive: { backgroundColor: '#C45338', transform: [{ scale: 1.08 }] },
  talkOrbIcon: { fontSize: 28 },
  talkHint: { fontSize: 13, fontWeight: '700', color: colors.text, textAlign: 'center' },
});
