import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  COMPANION_STRINGS,
  KURDISH_PROVERBS,
  RitualId,
  SupportedLanguage,
  VALLEY_STRINGS,
} from '@kac/shared';
import type { SpiritMood } from './valley/palette';
import { valleySoundscape } from '../services/soundscape';
import { colors, radii, spacing } from '../theme/tokens';

interface Props {
  visible: boolean;
  onClose: () => void;
  language: SupportedLanguage;
  companionName: string;
  onMoodChange?: (mood: SpiritMood | null) => void;
  onCompleteRitual: (ritual: RitualId, note?: string) => Promise<unknown>;
  onOpenChatPrompt?: (prompt: string) => void;
}

const BREATHE_SECONDS = 60;

function phaseForSecond(elapsed: number): 'inhale' | 'hold' | 'exhale' {
  const mod = elapsed % 14;
  if (mod < 4) return 'inhale';
  if (mod < 8) return 'hold';
  return 'exhale';
}

export function RitualModal({
  visible,
  onClose,
  language,
  companionName,
  onMoodChange,
  onCompleteRitual,
  onOpenChatPrompt,
}: Props) {
  const s = COMPANION_STRINGS;
  const isRTL = language === 'ckb';

  const [tab, setTab] = useState<RitualId>('breathe');
  const [breathing, setBreathing] = useState(false);
  const [remaining, setRemaining] = useState(BREATHE_SECONDS);
  const [proverbIdx, setProverbIdx] = useState(() => new Date().getDate() % KURDISH_PROVERBS.length);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [doneBanner, setDoneBanner] = useState<string | null>(null);

  const circleScale = useRef(new Animated.Value(0.75)).current;

  useEffect(() => {
    if (!visible) {
      setBreathing(false);
      setRemaining(BREATHE_SECONDS);
      setDoneBanner(null);
      onMoodChange?.(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  useEffect(() => {
    if (!breathing) {
      Animated.timing(circleScale, {
        toValue: 0.78,
        duration: 350,
        useNativeDriver: true,
      }).start();
      onMoodChange?.(null);
      return;
    }

    const elapsed = BREATHE_SECONDS - remaining;
    const phase = phaseForSecond(elapsed);
    onMoodChange?.(phase === 'hold' ? 'listening' : 'sleepy');

    const target = phase === 'inhale' ? 1.15 : phase === 'hold' ? 1.15 : 0.72;
    Animated.timing(circleScale, {
      toValue: target,
      duration: 950,
      useNativeDriver: true,
    }).start();
  }, [breathing, remaining, circleScale, onMoodChange]);

  useEffect(() => {
    if (!breathing) return;
    if (remaining <= 0) {
      setBreathing(false);
      valleySoundscape.playChime('ritual');
      onMoodChange?.('celebrate');
      setDoneBanner(s.breatheComplete[language]);
      void onCompleteRitual('breathe');
      return;
    }
    const id = setTimeout(() => setRemaining((r) => r - 1), 1000);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [breathing, remaining]);

  const elapsed = BREATHE_SECONDS - remaining;
  const phase = phaseForSecond(elapsed);
  const phaseText =
    phase === 'inhale'
      ? s.breatheInhale[language]
      : phase === 'hold'
        ? s.breatheHold[language]
        : s.breatheExhale[language];

  const proverb = KURDISH_PROVERBS[proverbIdx % KURDISH_PROVERBS.length];

  const handleSaveNote = async (kind: 'proverb' | 'goal') => {
    if (!note.trim() || saving) return;
    setSaving(true);
    await onCompleteRitual(kind, note.trim());
    valleySoundscape.playChime('ritual');
    onMoodChange?.('celebrate');
    const savedText = note.trim();
    setNote('');
    setSaving(false);
    setDoneBanner(s.ritualSaved[language]);
    if (onOpenChatPrompt && kind === 'proverb') {
      setTimeout(() => {
        onClose();
        onOpenChatPrompt(`${proverb.text[language]} — ${savedText}`);
      }, 650);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={[styles.headerRow, isRTL && styles.rowRtl]}>
            <Text style={styles.eyebrow}>{s.ritualsTitle[language]}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.tabs, isRTL && styles.rowRtl]}>
            {(
              [
                ['breathe', s.ritualBreathe[language]],
                ['proverb', s.ritualProverb[language]],
                ['goal', s.ritualGoal[language]],
              ] as Array<[RitualId, string]>
            ).map(([id, label]) => (
              <TouchableOpacity
                key={id}
                style={[styles.tab, tab === id && styles.tabActive]}
                onPress={() => {
                  setTab(id);
                  setDoneBanner(null);
                }}
              >
                <Text style={[styles.tabText, tab === id && styles.tabTextActive]}>{label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {doneBanner && (
            <View style={styles.banner}>
              <Text style={[styles.bannerText, isRTL && styles.rtlText]}>{doneBanner}</Text>
            </View>
          )}

          {tab === 'breathe' && (
            <View style={styles.breatheBox}>
              <View style={styles.ringWrap}>
                <Animated.View style={[styles.ring, { transform: [{ scale: circleScale }] }]}>
                  <Text style={styles.timerNum}>{remaining}s</Text>
                </Animated.View>
              </View>
              <Text style={[styles.phaseText, isRTL && styles.rtlText]}>
                {breathing ? phaseText : s.breatheComplete[language]}
              </Text>
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={() => {
                  if (breathing) {
                    setBreathing(false);
                  } else {
                    setDoneBanner(null);
                    setRemaining(BREATHE_SECONDS);
                    setBreathing(true);
                    valleySoundscape.playChime('spirit');
                  }
                }}
              >
                <Text style={styles.primaryText}>
                  {breathing ? s.stopBreathing[language] : s.startBreathing[language]}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {tab === 'proverb' && (
            <View style={styles.sectionBox}>
              <View style={styles.quoteCard}>
                <Text style={[styles.quoteText, isRTL && styles.rtlText]}>
                  “{proverb.text[language]}”
                </Text>
                <Text style={[styles.promptText, isRTL && styles.rtlText]}>
                  {proverb.prompt[language]}
                </Text>
                <TouchableOpacity
                  style={styles.cycleBtn}
                  onPress={() => setProverbIdx((i) => (i + 1) % KURDISH_PROVERBS.length)}
                >
                  <Text style={styles.cycleText}>↻</Text>
                </TouchableOpacity>
              </View>

              <TextInput
                value={note}
                onChangeText={setNote}
                placeholder={s.reflectionPlaceholder[language]}
                placeholderTextColor={colors.textMuted}
                multiline
                style={[styles.input, isRTL && styles.rtlInput]}
              />

              <TouchableOpacity
                style={[styles.primaryBtn, (!note.trim() || saving) && styles.disabled]}
                disabled={!note.trim() || saving}
                onPress={() => void handleSaveNote('proverb')}
              >
                <Text style={styles.primaryText}>
                  {s.shareReflection[language].replace('{name}', companionName)}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {tab === 'goal' && (
            <View style={styles.sectionBox}>
              <Text style={[styles.promptText, isRTL && styles.rtlText]}>
                {s.goalStepPlaceholder[language]}
              </Text>
              <TextInput
                value={note}
                onChangeText={setNote}
                placeholder={s.goalStepPlaceholder[language]}
                placeholderTextColor={colors.textMuted}
                multiline
                style={[styles.input, isRTL && styles.rtlInput]}
              />
              <TouchableOpacity
                style={[styles.primaryBtn, (!note.trim() || saving) && styles.disabled]}
                disabled={!note.trim() || saving}
                onPress={() => void handleSaveNote('goal')}
              >
                <Text style={styles.primaryText}>{s.save[language]}</Text>
              </TouchableOpacity>
            </View>
          )}

          <TouchableOpacity onPress={onClose} style={styles.footerClose}>
            <Text style={styles.footerCloseText}>{VALLEY_STRINGS.close[language]}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 28, 23, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    gap: spacing.md,
  },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowRtl: { flexDirection: 'row-reverse' },
  eyebrow: { fontSize: 15, fontWeight: '800', color: colors.secondary },
  closeBtn: { minWidth: 40, minHeight: 40, alignItems: 'center', justifyContent: 'center' },
  closeText: { fontSize: 16, fontWeight: '700', color: colors.textMuted },
  tabs: { flexDirection: 'row', gap: 6, backgroundColor: colors.surfaceSoft, padding: 4, borderRadius: radii.md },
  tab: { flex: 1, minHeight: 42, borderRadius: radii.sm, alignItems: 'center', justifyContent: 'center' },
  tabActive: { backgroundColor: colors.surface },
  tabText: { fontSize: 13, fontWeight: '700', color: colors.textMuted },
  tabTextActive: { color: colors.primary },
  banner: {
    backgroundColor: '#E5F1EB',
    borderRadius: radii.md,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: '#9DC4AD',
  },
  bannerText: { fontSize: 13, fontWeight: '700', color: colors.primary, textAlign: 'center' },
  rtlText: { textAlign: 'right', writingDirection: 'rtl' },
  rtlInput: { textAlign: 'right', writingDirection: 'rtl' },
  breatheBox: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.sm },
  ringWrap: { height: 154, alignItems: 'center', justifyContent: 'center' },
  ring: {
    width: 124,
    height: 124,
    borderRadius: 62,
    backgroundColor: '#DCECE2',
    borderWidth: 4,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerNum: { fontSize: 26, fontWeight: '800', color: colors.primary, fontVariant: ['tabular-nums'] },
  phaseText: { fontSize: 16, fontWeight: '700', color: colors.text },
  sectionBox: { gap: spacing.sm },
  quoteCard: {
    backgroundColor: '#F3EEE4',
    borderRadius: radii.md,
    padding: spacing.md,
    gap: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  quoteText: { fontSize: 16, fontWeight: '800', color: colors.text, lineHeight: 24 },
  promptText: { fontSize: 14, color: colors.textMuted, lineHeight: 20 },
  cycleBtn: { alignSelf: 'flex-end', minWidth: 36, minHeight: 36, alignItems: 'center', justifyContent: 'center' },
  cycleText: { fontSize: 16, fontWeight: '800', color: colors.primary },
  input: {
    minHeight: 80,
    backgroundColor: colors.bg,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
    fontSize: 14,
    color: colors.text,
    textAlignVertical: 'top',
  },
  primaryBtn: {
    minHeight: 46,
    width: '100%',
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  primaryText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  disabled: { opacity: 0.45 },
  footerClose: { alignItems: 'center', minHeight: 40, justifyContent: 'center' },
  footerCloseText: { fontSize: 13, fontWeight: '700', color: colors.textMuted },
});
