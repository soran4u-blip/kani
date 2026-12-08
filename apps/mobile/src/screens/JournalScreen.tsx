import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COMPANION_STRINGS } from '@kac/shared';
import { TopBar } from '../components/TopBar';
import { useApp } from '../context/AppContext';
import { colors, radii, spacing } from '../theme/tokens';

const CKB_WEEKDAYS = ['یەکشەممە', 'دووشەممە', 'سێشەممە', 'چوارشەممە', 'پێنجشەممە', 'هەینی', 'شەممە'];
const CKB_MONTHS = [
  'کانوونی دووەم',
  'شوبات',
  'ئازار',
  'نیسان',
  'ئایار',
  'حوزەیران',
  'تەممووز',
  'ئاب',
  'ئەیلوول',
  'تشرینی یەکەم',
  'تشرینی دووەم',
  'کانوونی یەکەم',
];

/** Short notes the companion wrote about past conversations, newest first. */
export function JournalScreen() {
  const {
    language,
    isRTL,
    journal,
    loadJournal,
    saveJournal,
    hasUnsavedChatForDiary,
    companionName,
    setScreen,
  } = useApp();
  const [writing, setWriting] = useState(false);
  const s = COMPANION_STRINGS;

  useEffect(() => {
    void loadJournal();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleWriteNow = async () => {
    if (writing) return;
    setWriting(true);
    await saveJournal();
    setWriting(false);
  };

  const dateLabel = (iso: string) => {
    const d = new Date(iso);
    if (language === 'ckb') {
      // Few devices ship a Sorani locale, so format it here.
      const day = String(d.getDate()).replace(/\d/g, (n) => '٠١٢٣٤٥٦٧٨٩'[Number(n)]);
      return `${CKB_WEEKDAYS[d.getDay()]}، ${day}ی ${CKB_MONTHS[d.getMonth()]}`;
    }
    return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  };

  return (
    <View style={styles.container}>
      <TopBar title={s.journalTitle[language]} onBack={() => setScreen('world')} />
      <ScrollView contentContainerStyle={styles.content}>
        {hasUnsavedChatForDiary && (
          <View style={[styles.promptCard, isRTL && styles.rowRtl]}>
            <Text style={[styles.promptText, isRTL && styles.rtlText]}>
              {s.diaryAfterTalkPrompt[language]}
            </Text>
            <TouchableOpacity
              style={styles.promptBtn}
              onPress={() => void handleWriteNow()}
              disabled={writing}
            >
              <Text style={styles.promptBtnText} numberOfLines={1}>
                {writing
                  ? s.journalWriting[language].replace('{name}', companionName)
                  : s.diarySaveNow[language]}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {journal.length === 0 && (
          <Text style={[styles.empty, isRTL && styles.rtl]}>
            {s.journalEmpty[language].replace('{name}', companionName)}
          </Text>
        )}
        {journal.map((entry) => (
          <View key={entry.id} style={styles.card}>
            <Text style={[styles.date, isRTL && styles.rtlText]}>{dateLabel(entry.createdAt)}</Text>
            <Text style={[styles.body, isRTL && styles.rtlText]}>{entry.content}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.md, gap: spacing.sm },
  rowRtl: { flexDirection: 'row-reverse' },
  promptCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    backgroundColor: '#EDF6F0',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: '#9DC4AD',
    padding: spacing.md,
  },
  promptText: { flex: 1, fontSize: 14, fontWeight: '700', color: colors.text },
  promptBtn: {
    minHeight: 40,
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  promptBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  empty: {
    fontSize: 15,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.xl,
    lineHeight: 22,
  },
  rtl: { writingDirection: 'rtl' },
  rtlText: { textAlign: 'right', writingDirection: 'rtl' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 6,
  },
  date: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.secondary,
    fontVariant: ['tabular-nums'],
  },
  body: { fontSize: 15, color: colors.text, lineHeight: 23 },
});
