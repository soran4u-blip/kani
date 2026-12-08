import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import {
  COMPANION,
  COMPANION_STRINGS,
  DECORATION_RULES,
  DecorationId,
  VALLEY_STRINGS,
  isNewroz,
  seasonFor,
  timeOfDayFor,
  valleyObjectsFor,
} from '@kac/shared';
import { CompanionAvatar } from '../components/CompanionAvatar';
import { TopBar } from '../components/TopBar';
import { Valley } from '../components/valley/Valley';
import type { SpiritMood } from '../components/valley/palette';
import { useApp } from '../context/AppContext';
import { colors, radii, spacing } from '../theme/tokens';

/** Re-reads the clock every minute so the valley follows the time of day. */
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
    language,
    isRTL,
    strings,
    memories,
    openChat,
    sendChatMessage,
    loadMemories,
    setScreen,
    companionName,
    today,
    loadToday,
    loadJournal,
    speaking,
  } = useApp();
  const now = useNow();
  const [quickText, setQuickText] = useState('');
  const [mood, setMood] = useState<SpiritMood>('idle');
  const [openMemoryId, setOpenMemoryId] = useState<string | null>(null);
  const [openDecoration, setOpenDecoration] = useState<DecorationId | null>(null);
  const s = COMPANION_STRINGS;

  // Opening the valley loads today's line and counts as a visit.
  useEffect(() => {
    void loadToday();
    void loadJournal();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  const decorationRule = DECORATION_RULES.find((r) => r.id === openDecoration);
  const next = today?.next;

  const season = seasonFor(now);
  const time = timeOfDayFor(now);
  const newroz = isNewroz(now);
  const objects = useMemo(() => valleyObjectsFor(memories, now), [memories, now]);
  const openMemory = objects.find((o) => o.memoryId === openMemoryId);
  const name = companionName;
  const spiritMood: SpiritMood = speaking ? 'speaking' : mood;

  const handleSpiritPress = async () => {
    setMood('listening');
    await openChat();
  };

  const handleNotebook = async () => {
    await loadMemories();
    setScreen('notebook');
  };

  const handleQuickSend = async () => {
    const trimmed = quickText.trim();
    if (!trimmed) return;
    setQuickText('');
    setMood('celebrate');
    await openChat();
    await sendChatMessage(trimmed);
  };

  const handleDailyActivity = async () => {
    setMood('celebrate');
    await openChat();
    await sendChatMessage(today?.moment.activity ?? COMPANION.world.dailyActivityPrompt[language]);
  };

  const sceneLabel = `${VALLEY_STRINGS.seasons[season][language]} · ${VALLEY_STRINGS.times[time][language]}`;
  const darkSky = time === 'night';

  return (
    <View style={styles.container}>
      <TopBar title={name} />

      <View style={styles.valley}>
        <Valley
          season={season}
          time={time}
          newroz={newroz}
          mood={spiritMood}
          objects={objects}
          decorations={today?.earned ?? []}
          onSpiritPress={handleSpiritPress}
          onObjectPress={(id) => {
            setOpenDecoration(null);
            setOpenMemoryId(id);
          }}
          onDecorationPress={(id) => {
            setOpenMemoryId(null);
            setOpenDecoration(id);
          }}
          fallback={
            <View style={styles.fallback}>
              <CompanionAvatar size="hero" animateMode={spiritMood} />
            </View>
          }
        />

        <View style={[styles.overlayTop, isRTL && styles.rowRtl]} pointerEvents="none">
          <View style={styles.chip}>
            <Text style={styles.chipText}>{sceneLabel}</Text>
          </View>
          {newroz && (
            <View style={[styles.chip, styles.newrozChip]}>
              <Text style={[styles.chipText, styles.newrozText]}>{VALLEY_STRINGS.newroz[language]}</Text>
            </View>
          )}
        </View>

        {!openMemory && !decorationRule && (
          <Text
            style={[styles.hint, darkSky && styles.hintOnDark, isRTL && styles.rtlText]}
            pointerEvents="none"
          >
            {VALLEY_STRINGS.hint[language].replace('{name}', name)}
          </Text>
        )}

        {decorationRule && (
          <View style={styles.memoryCard}>
            <Text style={[styles.memoryTitle, isRTL && styles.rtlText]}>{decorationRule.name[language]}</Text>
            <Text style={[styles.memoryText, isRTL && styles.rtlText]}>
              {s.decorationEarned[language].replace('{how}', decorationRule.howEarned[language])}
            </Text>
            <View style={[styles.memoryActions, isRTL && styles.rowRtl]}>
              <View />
              <TouchableOpacity onPress={() => setOpenDecoration(null)}>
                <Text style={styles.memoryClose}>{VALLEY_STRINGS.close[language]}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {openMemory && (
          <View style={styles.memoryCard}>
            <Text style={[styles.memoryTitle, isRTL && styles.rtlText]}>
              {VALLEY_STRINGS.memoryCardTitle[language]}
            </Text>
            <Text style={[styles.memoryText, isRTL && styles.rtlText]}>{openMemory.content}</Text>
            <View style={[styles.memoryActions, isRTL && styles.rowRtl]}>
              <TouchableOpacity onPress={handleNotebook}>
                <Text style={styles.memoryLink}>{strings.worldOpenNotebook}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setOpenMemoryId(null)}>
                <Text style={styles.memoryClose}>{VALLEY_STRINGS.close[language]}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      <View style={styles.panel}>
        <TouchableOpacity style={styles.activityCard} onPress={handleDailyActivity}>
          {today && (
            <>
              <Text style={[styles.activityLabel, isRTL && styles.rtlText]}>{s.dailyLineLabel[language]}</Text>
              <Text style={[styles.dailyLine, isRTL && styles.rtlText]}>{today.moment.line}</Text>
            </>
          )}
          <Text style={[styles.activityLabel, isRTL && styles.rtlText]}>{s.todayActivityLabel[language]}</Text>
          <Text style={[styles.activityPrompt, isRTL && styles.rtlText]}>
            {today?.moment.activity ?? COMPANION.world.dailyActivityPrompt[language]}
          </Text>
        </TouchableOpacity>

        {next && (
          <Text style={[styles.nextHint, isRTL && styles.rtlText]}>
            {s.nextDecoration[language].replace('{item}', next.rule.name[language])} ·{' '}
            {next.rule.howEarned[language]} ({next.have}/{next.rule.needed})
          </Text>
        )}

        <View style={[styles.quickChatBox, isRTL && styles.rowRtl]}>
          <TextInput
            value={quickText}
            onChangeText={setQuickText}
            placeholder={strings.chatPlaceholder}
            placeholderTextColor={colors.textMuted}
            style={[styles.quickInput, isRTL && styles.rtlInput]}
            onSubmitEditing={handleQuickSend}
          />
          <TouchableOpacity style={styles.quickBtn} onPress={handleQuickSend}>
            <Text style={styles.quickBtnText}>{strings.chatSend}</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.buttonRow, isRTL && styles.rowRtl]}>
          <TouchableOpacity style={styles.primaryCta} onPress={handleSpiritPress}>
            <Text style={styles.primaryCtaText}>{strings.worldStartChat}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryBtn} onPress={handleNotebook}>
            <Text style={styles.secondaryBtnText}>{strings.worldOpenNotebook}</Text>
          </TouchableOpacity>
        </View>
        <View style={[styles.linkRow, isRTL && styles.rowRtl]}>
          <TouchableOpacity onPress={() => setScreen('journal')}>
            <Text style={styles.link}>{s.journalTitle[language]}</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setScreen('voice')}>
            <Text style={styles.link}>{s.settingsLink[language]}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COMPANION.world.backdropColor },
  valley: { flex: 1, minHeight: 280 },
  fallback: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  overlayTop: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
    right: spacing.sm,
    flexDirection: 'row',
    gap: 6,
  },
  rowRtl: { flexDirection: 'row-reverse' },
  chip: {
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  chipText: { fontSize: 12, fontWeight: '700', color: colors.text },
  newrozChip: { backgroundColor: 'rgba(255,138,42,0.92)' },
  newrozText: { color: '#FFFFFF' },
  hint: {
    position: 'absolute',
    bottom: spacing.sm,
    alignSelf: 'center',
    fontSize: 12,
    color: colors.textMuted,
    backgroundColor: 'rgba(255,255,255,0.7)',
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
    overflow: 'hidden',
  },
  hintOnDark: { color: colors.text },
  rtlText: { textAlign: 'right', writingDirection: 'rtl' },
  memoryCard: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    bottom: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: spacing.md,
    gap: 6,
    borderWidth: 1,
    borderColor: colors.gold,
  },
  memoryTitle: { fontSize: 12, fontWeight: '700', color: colors.secondary },
  memoryText: { fontSize: 15, color: colors.text, lineHeight: 22 },
  memoryActions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  memoryLink: { fontSize: 13, fontWeight: '700', color: colors.primary },
  memoryClose: { fontSize: 13, fontWeight: '700', color: colors.textMuted },
  panel: {
    padding: spacing.md,
    gap: spacing.sm,
    backgroundColor: colors.bg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  activityCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: spacing.sm,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.gold,
    gap: 4,
  },
  activityLabel: { fontSize: 12, fontWeight: '700', color: colors.secondary },
  activityPrompt: { fontSize: 15, fontWeight: '700', color: colors.text },
  dailyLine: { fontSize: 15, color: colors.text, fontStyle: 'italic', marginBottom: 4 },
  nextHint: { fontSize: 12, color: colors.textMuted, textAlign: 'center' },
  linkRow: { flexDirection: 'row', justifyContent: 'center', gap: spacing.lg },
  link: { fontSize: 13, fontWeight: '700', color: colors.primary },
  quickChatBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 6,
    gap: 8,
  },
  quickInput: { flex: 1, paddingHorizontal: 10, paddingVertical: 6, fontSize: 14, color: colors.text },
  rtlInput: { textAlign: 'right', writingDirection: 'rtl' },
  quickBtn: {
    borderRadius: radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: COMPANION.world.themeColor,
  },
  quickBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  buttonRow: { flexDirection: 'row', gap: spacing.sm },
  primaryCta: {
    flex: 1,
    borderRadius: radii.pill,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: COMPANION.world.themeColor,
  },
  primaryCtaText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  secondaryBtn: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  secondaryBtnText: { fontSize: 13, fontWeight: '700', color: colors.text },
});
