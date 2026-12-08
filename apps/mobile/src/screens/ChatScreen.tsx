import React, { useState } from 'react';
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
import { COMPANION, COMPANION_STRINGS } from '@kac/shared';
import { SpiritView } from '../components/valley/SpiritView';
import { TopBar } from '../components/TopBar';
import { useApp } from '../context/AppContext';
import { useHoldToTalk } from '../services/voice';
import { colors, radii, spacing } from '../theme/tokens';

type VoiceState = 'off' | 'recording' | 'transcribing' | 'review';

export function ChatScreen() {
  const {
    language,
    isRTL,
    strings,
    messages,
    sendChatMessage,
    reportMessage,
    setScreen,
    companionName,
    saveJournal,
    voiceStatus,
    transcribe,
    speakReplies,
    toggleSpeakReplies,
    speaking,
  } = useApp();
  const s = COMPANION_STRINGS;
  const hold = useHoldToTalk();

  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [reportedId, setReportedId] = useState<string | null>(null);
  const [voiceMode, setVoiceMode] = useState<VoiceState>('off');
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [journalState, setJournalState] = useState<'idle' | 'writing'>('idle');

  const flash = (text: string) => {
    setNotice(text);
    setTimeout(() => setNotice((n) => (n === text ? null : n)), 3500);
  };

  const handleSend = async (textOverride?: string) => {
    const content = (textOverride ?? draft.trim()).trim();
    if (!content || sending) return;
    setDraft('');
    setVoiceTranscript('');
    setSending(true);
    await sendChatMessage(content);
    setSending(false);
  };

  const handleReport = async (id: string) => {
    await reportMessage(id);
    setReportedId(id);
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
    const text = recording ? await transcribe(recording) : null;
    if (text) {
      // Let the user check the words before sending; speech to text for Sorani is not perfect.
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
    await handleSend(voiceTranscript);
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

  const spiritMood =
    voiceMode === 'recording' || voiceMode === 'transcribing'
      ? 'listening'
      : sending || speaking
        ? 'speaking'
        : 'idle';

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <TopBar title={companionName} onBack={() => setScreen('world')} />

      <View style={[styles.charStrip, isRTL && styles.rowRtl]}>
        <SpiritView size="sm" mood={spiritMood} />
        <View style={styles.stripText}>
          <Text style={[styles.stripName, isRTL && styles.rtlText]}>{companionName}</Text>
          <Text style={[styles.stripRole, isRTL && styles.rtlText]}>
            {COMPANION.tagline[language]}
          </Text>
        </View>
        <View style={styles.stripActions}>
          <TouchableOpacity
            style={[styles.stripBtn, speakReplies && styles.stripBtnOn]}
            onPress={toggleSpeakReplies}
            accessibilityLabel={s.speakReplies[language]}
          >
            <Text style={styles.stripBtnText}>{speakReplies ? '🔊' : '🔈'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.stripBtn} onPress={handleSaveJournal}>
            <Text style={styles.stripBtnLabel}>
              {journalState === 'writing'
                ? s.journalWriting[language].replace('{name}', companionName)
                : s.saveToJournal[language]}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {notice && (
        <View style={styles.notice}>
          <Text style={[styles.noticeText, isRTL && styles.rtlText]}>{notice}</Text>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.messagesList}>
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

        {sending && (
          <View
            style={[
              styles.bubble,
              styles.aiBubble,
              isRTL ? styles.alignEnd : styles.alignStart,
            ]}
          >
            <Text style={[styles.typingText, isRTL && styles.rtlText]}>
              {strings.typing}
            </Text>
          </View>
        )}

        <View style={styles.topicsWrap}>
          <Text style={[styles.topicsTitle, isRTL && styles.rtlText]}>
            {strings.chatSuggestedTitle}
          </Text>
          {COMPANION.suggestedTopics.map((topic, idx) => (
            <TouchableOpacity
              key={idx}
              style={styles.topicChip}
              onPress={() => handleSend(topic[language])}
            >
              <Text style={[styles.topicText, isRTL && styles.rtlText]}>
                {topic[language]}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {voiceMode === 'review' && (
        <View style={styles.voiceTranscriptCard}>
          <Text style={[styles.voiceTranscriptLabel, isRTL && styles.rtlText]}>
            {strings.voiceTranscript}
          </Text>
          <TextInput
            value={voiceTranscript}
            onChangeText={setVoiceTranscript}
            placeholder={strings.voicePlaceholder}
            placeholderTextColor={colors.textMuted}
            style={[styles.voiceTranscriptInput, isRTL && styles.rtlInput]}
          />
          <View style={styles.voiceTranscriptActions}>
            <TouchableOpacity
              style={styles.voiceBtnCancel}
              onPress={() => {
                setVoiceMode('off');
                setVoiceTranscript('');
              }}
            >
              <Text style={styles.voiceBtnText}>{language === 'ckb' ? 'سڕینەوە' : 'Cancel'}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.voiceBtnSend, { backgroundColor: COMPANION.world.themeColor }]}
              onPress={handleSendVoice}
              disabled={!voiceTranscript.trim()}
            >
              <Text style={styles.voiceBtnText}>{strings.chatSend}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <View style={[styles.composer, isRTL && styles.rowRtl]}>
        <TouchableOpacity
          style={[
            styles.voiceBtn,
            voiceMode !== 'off' && styles.voiceBtnActive,
            !canTalk && styles.voiceBtnOff,
          ]}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          accessibilityLabel={s.holdToTalk[language]}
        >
          <Text style={styles.voiceIcon}>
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
          style={[styles.input, isRTL && styles.rtlInput]}
          onSubmitEditing={() => handleSend()}
        />
        <TouchableOpacity
          style={[styles.sendBtn, (!draft.trim() || sending) && styles.sendDisabled]}
          disabled={!draft.trim() || sending}
          onPress={() => handleSend()}
        >
          <Text style={styles.sendText}>{strings.chatSend}</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  charStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
    gap: spacing.sm,
  },
  stripText: { flex: 1 },
  stripName: { fontSize: 15, fontWeight: '700', color: colors.text },
  stripRole: { fontSize: 12, color: colors.secondary },
  stripActions: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  stripBtn: {
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: colors.surfaceSoft,
  },
  stripBtnOn: { borderColor: COMPANION.world.themeColor, backgroundColor: '#E7F0DF' },
  stripBtnText: { fontSize: 14 },
  stripBtnLabel: { fontSize: 12, fontWeight: '700', color: colors.text },
  notice: {
    backgroundColor: '#FFF7E0',
    borderBottomWidth: 1,
    borderBottomColor: colors.gold,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  noticeText: { fontSize: 13, color: colors.text },
  messagesList: { padding: spacing.md, gap: spacing.sm },
  bubble: {
    maxWidth: '82%',
    padding: spacing.md,
    borderRadius: radii.lg,
    gap: 6,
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
  typingText: { fontSize: 13, color: colors.textMuted, fontStyle: 'italic' },
  rtlText: { textAlign: 'right', writingDirection: 'rtl' },
  reportBtn: { alignSelf: 'flex-end' },
  reportText: { fontSize: 11, color: colors.textMuted },
  topicsWrap: { marginTop: spacing.md, gap: spacing.xs },
  topicsTitle: { fontSize: 12, fontWeight: '700', color: colors.textMuted },
  topicChip: {
    backgroundColor: colors.surfaceSoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  topicText: { fontSize: 13, color: colors.text, fontWeight: '600' },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.xs,
  },
  rowRtl: { flexDirection: 'row-reverse' },
  voiceBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  voiceBtnActive: {
    borderColor: colors.primary,
    backgroundColor: '#FCE7F3',
  },
  voiceBtnOff: { opacity: 0.5 },
  voiceIcon: { fontSize: 20 },
  input: {
    flex: 1,
    backgroundColor: colors.bg,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.text,
  },
  rtlInput: { textAlign: 'right', writingDirection: 'rtl' },
  sendBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  sendDisabled: { opacity: 0.45 },
  sendText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  voiceTranscriptCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
    marginHorizontal: spacing.md,
    marginBottom: spacing.xs,
  },
  voiceTranscriptLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
  },
  voiceTranscriptInput: {
    backgroundColor: colors.bg,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.text,
  },
  voiceTranscriptActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.xs,
  },
  voiceBtnCancel: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
  },
  voiceBtnText: {
    fontSize: 13,
    color: colors.text,
  },
  voiceBtnSend: {
    backgroundColor: COMPANION.world.themeColor,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    alignItems: 'center',
  },
});
