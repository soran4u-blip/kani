import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  COMPANION,
  COMPANION_STRINGS,
  DECORATION_RULES,
  DecorationId,
  SPIRIT_ACCESSORIES,
  VALLEY_STRINGS,
  isNewroz,
  seasonFor,
  timeOfDayFor,
  unlockedAccessories,
  valleyObjectsFor,
} from '@kac/shared';
import { CompanionAvatar } from '../components/CompanionAvatar';
import { Valley } from '../components/valley/Valley';
import type { SpiritMood } from '../components/valley/palette';
import { useApp } from '../context/AppContext';
import { useHoldToTalk } from '../services/voice';
import { colors, radii, spacing } from '../theme/tokens';

type VoiceState = 'off' | 'recording' | 'transcribing' | 'review';

function useNow(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

export function WorldScreen() {
  const {
    screen,
    setScreen,
    language,
    isRTL,
    strings,
    toggleLanguage,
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
    today,
    loadToday,
    loadJournal,
    saveJournal,
    voiceStatus,
    transcribe,
    speakReplies,
    toggleSpeakReplies,
    speaking,
  } = useApp();

  const now = useNow();
  const hold = useHoldToTalk();
  const scrollRef = useRef<ScrollView>(null);

  const [quickText, setQuickText] = useState('');
  const [draft, setDraft] = useState('');
  const [moodOverride, setMoodOverride] = useState<SpiritMood | null>(null);
  const [openMemoryId, setOpenMemoryId] = useState<string | null>(null);
  const [openDecoration, setOpenDecoration] = useState<DecorationId | null>(null);
  const [showStyleDrawer, setShowStyleDrawer] = useState(false);
  const [hideDailyCard, setHideDailyCard] = useState(false);
  const [talkMode, setTalkMode] = useState(false);
  const [voiceMode, setVoiceMode] = useState<VoiceState>('off');
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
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
    }
  }, [inChat]);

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

  const flash = (text: string) => {
    setNotice(text);
    setTimeout(() => setNotice((n) => (n === text ? null : n)), 3500);
  };

  const season = seasonFor(now);
  const time = timeOfDayFor(now);
  const newroz = isNewroz(now);
  const darkSky = time === 'night';

  const objects = useMemo(() => valleyObjectsFor(memories, now), [memories, now]);
  const openMemory = objects.find((o) => o.memoryId === openMemoryId);
  const decorationRule = DECORATION_RULES.find((r) => r.id === openDecoration);
  const next = today?.next;

  const unlockedSet = useMemo(
    () =>
      new Set(
        unlockedAccessories(
          today?.stats ?? {
            journalEntries: 0,
            visitDays: 1,
            goals: memories.filter((m) => m.isActive && m.category === 'goal').length,
            memories: memories.filter((m) => m.isActive).length,
          },
        ),
      ),
    [today?.stats, memories],
  );

  const spiritMood: SpiritMood =
    voiceMode === 'recording' || voiceMode === 'transcribing'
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

  const sceneMeta = `${VALLEY_STRINGS.seasons[season][language]} · ${VALLEY_STRINGS.times[time][language]}${newroz ? ` · ${VALLEY_STRINGS.newroz[language]}` : ''}`;

  const handleOpenChat = async (startInTalk = false) => {
    setOpenMemoryId(null);
    setOpenDecoration(null);
    setShowStyleDrawer(false);
    setTalkMode(startInTalk);
    setMoodOverride('listening');
    setTimeout(() => setMoodOverride(null), 900);
    await openChat();
  };

  const handleQuickSend = async () => {
    const trimmed = quickText.trim();
    if (!trimmed) return;
    setQuickText('');
    setTalkMode(false);
    await openChat();
    await sendChatMessage(trimmed);
  };

  const handleChatSend = async (textOverride?: string) => {
    const content = (textOverride ?? draft.trim()).trim();
    if (!content || sendingMessage) return;
    setDraft('');
    setVoiceTranscript('');
    await sendChatMessage(content);
  };

  const handleDailyActivity = async () => {
    const prompt = today?.moment.activity ?? COMPANION.world.dailyActivityPrompt[language];
    setTalkMode(false);
    await openChat();
    await sendChatMessage(prompt);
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

  const canTalk = Boolean(voiceStatus?.canTranscribe);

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
          mode={viewMode}
          focusTarget={focusTarget}
          objects={objects}
          decorations={today?.earned ?? []}
          onSpiritPress={() => {
            if (!inChat) void handleOpenChat(false);
          }}
          onObjectPress={(id) => {
            setShowStyleDrawer(false);
            setOpenDecoration(null);
            setOpenMemoryId(id);
          }}
          onDecorationPress={(id) => {
            setShowStyleDrawer(false);
            setOpenMemoryId(null);
            setOpenDecoration(id);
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

      {/* Top Floating Navigation Bar */}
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
                  setTalkMode(false);
                  setScreen('world');
                }}
              >
                <Text style={[styles.navBtnText, darkSky && styles.textOnDark]}>
                  {s.valleyView[language]}
                </Text>
              </TouchableOpacity>
            ) : null}
            <View>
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
                <TouchableOpacity style={styles.navLink} onPress={handleNotebook}>
                  <Text style={[styles.navLinkText, darkSky && styles.textOnDark]}>
                    {strings.worldOpenNotebook}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.navLink} onPress={() => setScreen('journal')}>
                  <Text style={[styles.navLinkText, darkSky && styles.textOnDark]}>
                    {s.journalTitle[language]}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.navLink}
                  onPress={() => {
                    setOpenMemoryId(null);
                    setOpenDecoration(null);
                    setShowStyleDrawer((v) => !v);
                  }}
                >
                  <Text style={[styles.navLinkText, darkSky && styles.textOnDark]}>
                    {s.accessoriesTitle[language].replace('{name}', '').trim()}
                  </Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <TouchableOpacity
                  style={styles.navLink}
                  onPress={() => setTalkMode((t) => !t)}
                >
                  <Text style={[styles.navLinkText, darkSky && styles.textOnDark]}>
                    {talkMode ? s.exitTalkMode[language] : s.talkMode[language]}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.navLink} onPress={toggleSpeakReplies}>
                  <Text style={[styles.navLinkText, darkSky && styles.textOnDark]}>
                    {speakReplies ? '🔊' : '🔈'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.navLink} onPress={handleSaveJournal}>
                  <Text style={[styles.navLinkText, darkSky && styles.textOnDark]}>
                    {journalState === 'writing'
                      ? s.journalWriting[language].replace('{name}', companionName)
                      : s.saveToJournal[language]}
                  </Text>
                </TouchableOpacity>
              </>
            )}

            <TouchableOpacity style={styles.langSwitch} onPress={toggleLanguage}>
              <Text style={styles.langSwitchText}>{strings.switchLanguage}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {notice && (
        <View style={styles.noticeWrap} pointerEvents="none">
          <View style={styles.noticeCard}>
            <Text style={[styles.noticeText, isRTL && styles.rtlText]}>{notice}</Text>
          </View>
        </View>
      )}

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

            {/* Accessory & Style drawer */}
            {showStyleDrawer && (
              <View style={styles.floatCard}>
                <View style={[styles.cardActions, isRTL && styles.rowRtl]}>
                  <Text style={[styles.cardEyebrow, isRTL && styles.rtlText]}>
                    {s.accessoriesTitle[language].replace('{name}', companionName)}
                  </Text>
                  <TouchableOpacity onPress={() => setScreen('voice')}>
                    <Text style={styles.cardActionPrimary}>{s.settingsLink[language]}</Text>
                  </TouchableOpacity>
                </View>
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
                <View style={[styles.cardActions, isRTL && styles.rowRtl]}>
                  <View />
                  <TouchableOpacity onPress={() => setShowStyleDrawer(false)}>
                    <Text style={styles.cardActionMuted}>{VALLEY_STRINGS.close[language]}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* Daily Thought & Prompt Floating Card */}
            {!openMemory && !decorationRule && !showStyleDrawer && !hideDailyCard && (
              <View style={styles.dailyFloat}>
                <TouchableOpacity style={styles.dailyTouch} onPress={handleDailyActivity}>
                  {today && (
                    <>
                      <Text style={[styles.cardEyebrow, isRTL && styles.rtlText]}>
                        {s.dailyLineLabel[language]}
                      </Text>
                      <Text style={[styles.dailyThought, isRTL && styles.rtlText]}>
                        “{today.moment.line}”
                      </Text>
                    </>
                  )}
                  <Text style={[styles.dailyPrompt, isRTL && styles.rtlText]}>
                    {today?.moment.activity ?? COMPANION.world.dailyActivityPrompt[language]}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.dismissBtn}
                  onPress={() => setHideDailyCard(true)}
                  accessibilityLabel={VALLEY_STRINGS.close[language]}
                >
                  <Text style={styles.dismissText}>✕</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Bottom Valley Dock */}
            <View style={styles.bottomDock}>
              {next && (
                <Text style={[styles.nextProgress, darkSky && styles.metaOnDark, isRTL && styles.rtlText]}>
                  {s.nextDecoration[language].replace('{item}', next.rule.name[language])} ·{' '}
                  {next.rule.howEarned[language]} ({next.have}/{next.rule.needed})
                </Text>
              )}

              <View style={[styles.composerBar, isRTL && styles.rowRtl]}>
                <TouchableOpacity
                  style={[styles.iconCircle, !canTalk && styles.iconCircleMuted]}
                  onPress={() => void handleOpenChat(true)}
                  accessibilityLabel={s.talkMode[language]}
                >
                  <Text style={styles.iconCircleText}>🎙️</Text>
                </TouchableOpacity>

                <TextInput
                  value={quickText}
                  onChangeText={setQuickText}
                  placeholder={strings.chatPlaceholder}
                  placeholderTextColor={colors.textMuted}
                  style={[styles.composerInput, isRTL && styles.rtlInput]}
                  onSubmitEditing={handleQuickSend}
                />

                {quickText.trim() ? (
                  <TouchableOpacity style={styles.sendPill} onPress={handleQuickSend}>
                    <Text style={styles.sendPillText}>{strings.chatSend}</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={styles.sendPill}
                    onPress={() => void handleOpenChat(false)}
                  >
                    <Text style={styles.sendPillText}>{s.exitTalkMode[language]}</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </View>
        </View>
      )}

      {/* CHAT MODE OVERLAY (Seamless over upper 3D Hawrê stage) */}
      {inChat && !talkMode && (
        <View style={styles.chatOverlay} pointerEvents="box-none">
          <View style={styles.chatSheet}>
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
                      {language === 'ckb' ? 'سڕینەوە' : 'Cancel'}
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
                  (!draft.trim() || sendingMessage) && styles.sendDisabled,
                ]}
                disabled={!draft.trim() || sendingMessage}
                onPress={() => void handleChatSend()}
              >
                <Text style={styles.sendPillText}>{strings.chatSend}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* AMBIENT VOICE / TALK MODE OVERLAY */}
      {inChat && talkMode && (
        <View style={styles.talkOverlay} pointerEvents="box-none">
          <View style={styles.talkPanel}>
            {lastAssistantMsg && (
              <View style={styles.talkCaptionCard}>
                <Text style={[styles.talkCaption, isRTL && styles.rtlText]}>
                  {lastAssistantMsg.content}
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
                      {language === 'ckb' ? 'سڕینەوە' : 'Cancel'}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.sendPill} onPress={handleSendVoice}>
                    <Text style={styles.sendPillText}>{strings.chatSend}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <View style={styles.talkControls}>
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
                <Text style={[styles.talkHint, darkSky && styles.textOnDark]}>
                  {voiceMode === 'recording'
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
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    gap: spacing.xs,
  },
  topBarDark: {
    backgroundColor: colors.surfaceGlassNight,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  rowRtl: { flexDirection: 'row-reverse' },
  brandZone: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexShrink: 1 },
  brandZoneRtl: { flexDirection: 'row-reverse' },
  brandName: { fontSize: 17, fontWeight: '700', color: colors.text },
  metaLine: { fontSize: 12, color: colors.textMuted, marginTop: 1 },
  metaOnDark: { color: 'rgba(241, 245, 249, 0.78)' },
  textOnDark: { color: '#F8FAFC' },
  navLinks: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flexWrap: 'wrap' },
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
  noticeWrap: {
    position: 'absolute',
    top: 74,
    left: spacing.md,
    right: spacing.md,
    alignItems: 'center',
    zIndex: 30,
  },
  noticeCard: {
    backgroundColor: '#FFF7E0',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.gold,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
  },
  noticeText: { fontSize: 13, fontWeight: '600', color: colors.text },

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
  accessoryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  accessoryItem: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  accessoryItemActive: { borderColor: colors.primary, backgroundColor: '#E5F1EB' },
  accessoryItemLocked: { opacity: 0.65 },
  accessoryName: { fontSize: 13, fontWeight: '700', color: colors.text },
  accessoryNameActive: { color: colors.primary },
  accessoryUnlock: { fontSize: 11, color: colors.textMuted, marginTop: 2 },

  dailyFloat: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.surfaceGlass,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: 'rgba(223, 177, 88, 0.7)',
    padding: spacing.md,
    gap: spacing.sm,
  },
  dailyTouch: { flex: 1, gap: 4 },
  dailyThought: { fontSize: 14, color: colors.text, fontStyle: 'italic', lineHeight: 20 },
  dailyPrompt: { fontSize: 15, fontWeight: '700', color: colors.primary, marginTop: 2 },
  dismissBtn: { padding: 4 },
  dismissText: { fontSize: 13, color: colors.textMuted, fontWeight: '700' },

  bottomDock: { gap: 6 },
  nextProgress: { fontSize: 12, color: colors.text, textAlign: 'center', fontWeight: '600' },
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
    gap: 4,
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
  },
  talkCaption: { fontSize: 15, color: colors.text, lineHeight: 23, textAlign: 'center' },
  talkControls: { alignItems: 'center', gap: 10 },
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
  talkHint: { fontSize: 13, fontWeight: '700', color: colors.text },
});
