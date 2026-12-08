import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COMPANION } from '@kac/shared';
import { SpiritView } from '../components/valley/SpiritView';
import { TopBar } from '../components/TopBar';
import { useApp } from '../context/AppContext';
import { colors, radii, spacing } from '../theme/tokens';

/**
 * Asks whether the companion may check in first. Yes asks the phone for
 * notification permission; check-ins are then scheduled daily at 20:00, which
 * the user can change in the settings.
 */
export function CheckinScreen() {
  const { language, isRTL, strings, completeOnboarding, setScreen, companionName, user } = useApp();
  const [saving, setSaving] = useState(false);

  const answer = async (allow: boolean) => {
    if (saving) return;
    setSaving(true);
    await completeOnboarding(allow);
    setSaving(false);
  };

  return (
    <View style={styles.container}>
      <TopBar onBack={() => setScreen('paywall')} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <SpiritView size="lg" mood="speaking" />
        </View>

        <View style={[styles.preview, isRTL && styles.rowRtl]}>
          <View style={styles.previewIcon}>
            <Text style={styles.previewIconText}>{companionName.charAt(0)}</Text>
          </View>
          <View style={styles.previewBody}>
            <Text style={[styles.previewName, isRTL && styles.rtlText]}>
              {companionName}
            </Text>
            <Text style={[styles.previewText, isRTL && styles.rtlText]}>
              {language === 'ckb'
                ? `سڵاو ${user?.displayName ?? ''}، ڕۆژەکەت چۆن بوو؟`
                : `Hi ${user?.displayName ?? ''}, how was your day?`}
            </Text>
          </View>
        </View>

        <Text style={[styles.title, isRTL && styles.rtlCenter]}>{strings.notifTitle}</Text>
        <Text style={[styles.subtitle, isRTL && styles.rtlCenter]}>{strings.notifSubtitle}</Text>

        <TouchableOpacity
          style={[styles.cta, saving && styles.disabled]}
          disabled={saving}
          onPress={() => answer(true)}
        >
          <Text style={styles.ctaText}>{strings.notifAllow}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.skip} disabled={saving} onPress={() => answer(false)}>
          <Text style={styles.skipText}>{strings.notifSkip}</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.md },
  hero: { alignItems: 'center', marginBottom: spacing.sm },
  preview: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  rowRtl: { flexDirection: 'row-reverse' },
  previewIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: COMPANION.world.themeColor,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewIconText: { color: '#FFFFFF', fontSize: 18, fontWeight: '800' },
  previewBody: { flex: 1, gap: 2 },
  previewName: { fontSize: 13, fontWeight: '700', color: colors.text },
  previewText: { fontSize: 14, color: colors.text },
  title: { fontSize: 24, fontWeight: '800', color: colors.text, textAlign: 'center' },
  subtitle: { fontSize: 15, color: colors.textMuted, textAlign: 'center', lineHeight: 22 },
  rtlCenter: { writingDirection: 'rtl' },
  rtlText: { textAlign: 'right', writingDirection: 'rtl' },
  cta: {
    backgroundColor: COMPANION.world.themeColor,
    borderRadius: radii.pill,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  disabled: { opacity: 0.5 },
  ctaText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  skip: { alignItems: 'center', paddingVertical: spacing.sm },
  skipText: { color: colors.textMuted, fontSize: 15, fontWeight: '600' },
});
