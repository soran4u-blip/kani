import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { PLANS, COMPANION } from '@kac/shared';
import { TopBar } from '../components/TopBar';
import { useApp } from '../context/AppContext';
import { colors, radii, spacing } from '../theme/tokens';

/**
 * Plan choice. Payments are not connected yet, so premium is shown as
 * "coming soon" and the only way forward is the free plan.
 */
export function PaywallScreen() {
  const { language, isRTL, strings, setScreen } = useApp();

  return (
    <View style={styles.container}>
      <TopBar onBack={() => setScreen('voice')} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, isRTL && styles.rtlText]}>{strings.paywallTitle}</Text>
        <Text style={[styles.subtitle, isRTL && styles.rtlText]}>{strings.paywallSubtitle}</Text>

        {PLANS.map((plan) => {
          const isFree = plan.id === 'free';
          return (
            <View key={plan.id} style={[styles.card, isFree ? styles.cardActive : styles.cardMuted]}>
              <View style={[styles.cardHeader, isRTL && styles.rowRtl]}>
                <Text style={styles.planName}>{plan.name[language]}</Text>
                <Text style={[styles.badge, isFree ? styles.badgeActive : styles.badgeSoon]}>
                  {isFree ? strings.paywallCurrent : strings.paywallComingSoon}
                </Text>
              </View>
              {plan.features.map((feature, i) => (
                <Text key={i} style={[styles.feature, isRTL && styles.rtlText]}>
                  ✓ {feature[language]}
                </Text>
              ))}
            </View>
          );
        })}

        <TouchableOpacity style={styles.cta} onPress={() => setScreen('checkin')}>
          <Text style={styles.ctaText}>{strings.paywallContinueFree}</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.md },
  title: { fontSize: 26, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: 15, color: colors.textMuted, lineHeight: 22 },
  rtlText: { textAlign: 'right', writingDirection: 'rtl' },
  rowRtl: { flexDirection: 'row-reverse' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    gap: spacing.xs,
    borderWidth: 2,
  },
  cardActive: { borderColor: colors.secondary },
  cardMuted: { borderColor: colors.border, opacity: 0.75 },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  planName: { fontSize: 20, fontWeight: '800', color: colors.text },
  badge: {
    fontSize: 12,
    fontWeight: '700',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.pill,
    overflow: 'hidden',
  },
  badgeActive: { backgroundColor: colors.secondary, color: '#FFFFFF' },
  badgeSoon: { backgroundColor: colors.gold, color: colors.text },
  feature: { fontSize: 15, color: colors.text, lineHeight: 22 },
  cta: {
    backgroundColor: COMPANION.world.themeColor,
    borderRadius: radii.pill,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  ctaText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
