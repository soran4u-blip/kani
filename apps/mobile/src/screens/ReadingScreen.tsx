import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { READING_QUESTIONS, ReadingAnswers, COMPANION } from '@kac/shared';
import { SpiritView } from '../components/valley/SpiritView';
import { TopBar } from '../components/TopBar';
import { useApp } from '../context/AppContext';
import { colors, radii, spacing } from '../theme/tokens';

const TYPING_DELAY_MS = 700;

const EASTERN_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const localizeDigits = (text: string, language: string) =>
  language === 'ckb' ? text.replace(/[0-9]/g, (d) => EASTERN_DIGITS[Number(d)]) : text;

/** The character asks a few questions, one at a time, in chat bubbles. */
export function ReadingScreen() {
  const { language, isRTL, strings, user, submitReading } = useApp();
  const [answers, setAnswers] = useState<ReadingAnswers>({});
  const [typing, setTyping] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [failed, setFailed] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const answeredCount = READING_QUESTIONS.filter((q) => answers[q.id]).length;
  const current = READING_QUESTIONS[answeredCount];
  const total = READING_QUESTIONS.length;
  const name = user?.displayName ?? '';

  // Show "typing..." briefly before each new question.
  useEffect(() => {
    if (!current) return;
    setTyping(true);
    const timer = setTimeout(() => setTyping(false), TYPING_DELAY_MS);
    return () => clearTimeout(timer);
  }, [answeredCount, current]);

  const submit = async (all: ReadingAnswers) => {
    setSubmitting(true);
    setFailed(false);
    const ok = await submitReading(all);
    setSubmitting(false);
    if (!ok) setFailed(true);
  };

  const choose = (optionId: string) => {
    if (!current || typing || submitting) return;
    const next = { ...answers, [current.id]: optionId };
    setAnswers(next);
    if (answeredCount + 1 === total) submit(next);
  };

  const undo = () => {
    if (submitting || answeredCount === 0) return;
    const last = READING_QUESTIONS[Math.min(answeredCount, total) - 1];
    const next = { ...answers };
    delete next[last.id];
    setAnswers(next);
    setFailed(false);
  };

  const bubbleAlign = (fromUser: boolean) =>
    fromUser === isRTL ? styles.alignStart : styles.alignEnd;

  return (
    <View style={styles.container}>
      <TopBar
        // On the first question the AI badge takes the left slot and the title would be cut off.
        title={answeredCount > 0 ? strings.readingTitle : undefined}
        onBack={answeredCount > 0 && !submitting ? undo : undefined}
      />

      <View style={styles.progressRow}>
        <View style={[styles.dots, isRTL && styles.rowRtl]}>
          {READING_QUESTIONS.map((q, i) => (
            <View
              key={q.id}
              style={[
                styles.dot,
                i < answeredCount && styles.dotDone,
                i === answeredCount && styles.dotCurrent,
              ]}
            />
          ))}
        </View>
        <Text style={styles.progressText}>
          {localizeDigits(
            strings.readingProgress
              .replace('{n}', String(Math.min(answeredCount + 1, total)))
              .replace('{total}', String(total)),
            language,
          )}
        </Text>
      </View>

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.thread}
        // Keep the newest bubble in view, also when the answer panel resizes the list.
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        onLayout={() => scrollRef.current?.scrollToEnd({ animated: false })}
      >
        <View style={styles.avatar}>
          <SpiritView size="sm" mood={typing || submitting ? 'speaking' : 'idle'} />
        </View>

        {READING_QUESTIONS.slice(0, answeredCount + 1).map((q) => {
          const chosen = q.options.find((o) => o.id === answers[q.id]);
          const isCurrentTyping = q === current && typing;
          return (
            <React.Fragment key={q.id}>
              {!isCurrentTyping && (
                <View style={[styles.bubble, styles.aiBubble, bubbleAlign(false)]}>
                  <Text style={[styles.aiText, isRTL && styles.rtlText]}>
                    {q.prompt[language].replace('{name}', name)}
                  </Text>
                </View>
              )}
              {chosen && (
                <View style={[styles.bubble, styles.userBubble, bubbleAlign(true)]}>
                  <Text style={[styles.userText, isRTL && styles.rtlText]}>
                    {chosen.label[language]}
                  </Text>
                </View>
              )}
            </React.Fragment>
          );
        })}

        {(typing && current) || submitting ? (
          <View style={[styles.bubble, styles.aiBubble, bubbleAlign(false)]}>
            <Text style={[styles.typingText, isRTL && styles.rtlText]}>{strings.typing}</Text>
          </View>
        ) : null}

        {failed && (
          <View style={styles.errorCard}>
            <Text style={[styles.errorText, isRTL && styles.rtlText]}>{strings.readingError}</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={() => submit(answers)}>
              <Text style={styles.retryText}>{strings.retry}</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {current && !typing && (
        <View style={styles.options}>
          {current.options.map((option) => (
            <TouchableOpacity
              key={option.id}
              style={styles.option}
              onPress={() => choose(option.id)}
              accessibilityRole="button"
            >
              <Text style={[styles.optionText, isRTL && styles.rtlText]}>
                {option.label[language]}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {submitting && (
        <View style={styles.options}>
          <ActivityIndicator color={COMPANION.world.themeColor} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  progressRow: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingBottom: spacing.sm,
  },
  dots: { flexDirection: 'row', gap: 6 },
  rowRtl: { flexDirection: 'row-reverse' },
  dot: {
    width: 22,
    height: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.border,
  },
  dotDone: { backgroundColor: colors.secondary },
  dotCurrent: { backgroundColor: colors.primary },
  progressText: { fontSize: 12, color: colors.textMuted, fontWeight: '600' },
  thread: { padding: spacing.md, gap: spacing.sm },
  avatar: { alignItems: 'center', marginBottom: spacing.sm },
  bubble: {
    maxWidth: '85%',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
  },
  alignStart: { alignSelf: 'flex-start' },
  alignEnd: { alignSelf: 'flex-end' },
  aiBubble: {
    backgroundColor: colors.aiBubble,
    borderWidth: 1,
    borderColor: colors.border,
  },
  userBubble: { backgroundColor: colors.userBubble },
  aiText: { fontSize: 16, color: colors.text, lineHeight: 23 },
  userText: { fontSize: 15, color: '#FFFFFF', lineHeight: 21, fontWeight: '600' },
  typingText: { fontSize: 14, color: colors.textMuted, fontStyle: 'italic' },
  rtlText: { textAlign: 'right', writingDirection: 'rtl' },
  options: {
    padding: spacing.md,
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surfaceSoft,
  },
  option: {
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.primary,
    paddingVertical: 12,
    paddingHorizontal: spacing.md,
    alignItems: 'center',
  },
  optionText: { fontSize: 15, color: colors.primary, fontWeight: '700', textAlign: 'center' },
  errorCard: {
    backgroundColor: '#FDECEC',
    borderRadius: radii.md,
    padding: spacing.md,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: '#F5C2C2',
  },
  errorText: { fontSize: 14, color: colors.danger, lineHeight: 20 },
  retryBtn: {
    alignSelf: 'center',
    backgroundColor: colors.danger,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  retryText: { color: '#FFFFFF', fontWeight: '700' },
});
