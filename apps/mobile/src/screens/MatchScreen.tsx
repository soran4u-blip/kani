import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  COMPANION,
  COMPANION_STRINGS,
  READING_ARCHETYPES,
  SPIRIT_COLORS,
  isReadingArchetype,
} from '@kac/shared';
import { SpiritView } from '../components/valley/SpiritView';
import { TopBar } from '../components/TopBar';
import { useApp } from '../context/AppContext';
import { colors, radii, spacing } from '../theme/tokens';

/** Shows the user's reading and the character it matched them with. */
export function MatchScreen() {
  const {
    language,
    isRTL,
    strings,
    user,
    memories,
    accessory,
    spiritColor,
    setSpiritColor,
    setScreen,
  } = useApp();
  const archetype = isReadingArchetype(user?.readingArchetype)
    ? READING_ARCHETYPES[user.readingArchetype]
    : READING_ARCHETYPES.listener;

  const fromReading = memories.filter((m) => m.sourceMessageId === 'onboarding_reading');

  return (
    <View style={styles.container}>
      <TopBar onBack={() => setScreen('reading')} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <SpiritView size="hero" mood="celebrate" accessory={accessory} spiritColor={spiritColor} />
        </View>

        <View style={styles.colorCrafting}>
          <Text style={styles.colorPrompt}>{COMPANION_STRINGS.pickSpiritColor[language]}</Text>
          <View style={[styles.swatchRow, isRTL && styles.rowRtl]}>
            {SPIRIT_COLORS.map((item) => {
              const active = spiritColor === item.id;
              return (
                <TouchableOpacity
                  key={item.id}
                  style={[styles.swatchBtn, active && styles.swatchBtnActive]}
                  onPress={() => setSpiritColor(item.id)}
                  accessibilityLabel={item.name[language]}
                >
                  <View style={[styles.swatchDot, { backgroundColor: item.body }]} />
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <Text style={styles.eyebrow}>{strings.matchEyebrow}</Text>
        <Text style={styles.readingName}>
          {archetype.emoji} {archetype.name[language]}
        </Text>
        <Text style={[styles.description, isRTL && styles.rtlCenter]}>
          {archetype.description[language]}
        </Text>

        <View style={styles.matchCard}>
          <Text style={[styles.matchTitle, isRTL && styles.rtlText]}>
            {strings.matchTitle.replace('{character}', COMPANION.name[language])}
          </Text>
          <Text style={[styles.matchTagline, isRTL && styles.rtlText]}>
            {COMPANION.tagline[language]}
          </Text>
          <Text style={[styles.promise, isRTL && styles.rtlText]}>
            {archetype.promise[language]}
          </Text>
          <View style={[styles.traits, isRTL && styles.rowRtl]}>
            {COMPANION.personalityTraits.map((trait, i) => (
              <Text key={i} style={styles.traitChip}>
                {trait[language]}
              </Text>
            ))}
          </View>
        </View>

        {fromReading.length > 0 && (
          <View style={styles.notebookCard}>
            <Text style={[styles.notebookNote, isRTL && styles.rtlText]}>
              📓 {strings.matchMemoriesNote}
            </Text>
            {fromReading.map((m) => (
              <Text key={m.id} style={[styles.memoryLine, isRTL && styles.rtlText]}>
                • {m.content}
              </Text>
            ))}
          </View>
        )}

        <TouchableOpacity style={styles.cta} onPress={() => setScreen('name')}>
          <Text style={styles.ctaText}>{strings.continueButton}</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.md },
  hero: { alignItems: 'center' },
  colorCrafting: { alignItems: 'center', gap: 8, marginBottom: spacing.xs },
  colorPrompt: { fontSize: 13, fontWeight: '700', color: colors.textMuted },
  swatchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  swatchBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatchBtnActive: { borderColor: colors.primary, borderWidth: 3 },
  swatchDot: { width: 28, height: 28, borderRadius: 14 },
  eyebrow: {
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '700',
    color: colors.secondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  readingName: { textAlign: 'center', fontSize: 30, fontWeight: '800', color: colors.text },
  description: {
    textAlign: 'center',
    fontSize: 15,
    color: colors.textMuted,
    lineHeight: 22,
  },
  rtlCenter: { writingDirection: 'rtl' },
  rtlText: { textAlign: 'right', writingDirection: 'rtl' },
  rowRtl: { flexDirection: 'row-reverse' },
  matchCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 2,
    borderColor: COMPANION.world.themeColor,
    gap: spacing.xs,
  },
  matchTitle: { fontSize: 18, fontWeight: '800', color: COMPANION.world.themeColor },
  matchTagline: { fontSize: 13, color: colors.textMuted },
  promise: { fontSize: 15, color: colors.text, lineHeight: 22, marginTop: spacing.xs },
  traits: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.xs },
  traitChip: {
    backgroundColor: colors.surfaceSoft,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radii.pill,
    fontSize: 12,
    color: colors.text,
    overflow: 'hidden',
  },
  notebookCard: {
    backgroundColor: colors.surfaceSoft,
    borderRadius: radii.md,
    padding: spacing.md,
    gap: 6,
  },
  notebookNote: { fontSize: 13, color: colors.textMuted, lineHeight: 19, marginBottom: 4 },
  memoryLine: { fontSize: 14, color: colors.text },
  cta: {
    backgroundColor: COMPANION.world.themeColor,
    borderRadius: radii.pill,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  ctaText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
