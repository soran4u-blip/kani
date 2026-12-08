import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COMPANION, COMPANION_STRINGS, PLANS, SubscriptionTier } from '@kac/shared';
import { TopBar } from '../components/TopBar';
import { useApp } from '../context/AppContext';
import { colors, radii, spacing } from '../theme/tokens';

interface TierOption {
  tier: SubscriptionTier;
  title: { ckb: string; en: string };
  price: { ckb: string; en: string };
  features: Array<{ ckb: string; en: string }>;
}

const TIERS: TierOption[] = [
  {
    tier: 'free',
    title: PLANS[0].name,
    price: { ckb: '٠ $', en: '$0' },
    features: PLANS[0].features,
  },
  {
    tier: 'premium_monthly',
    title: { ckb: 'پریمیۆمی مانگانە', en: 'Premium Monthly' },
    price: { ckb: '٤.٩٩ $ / مانگ', en: '$4.99 / mo' },
    features: PLANS[1].features,
  },
  {
    tier: 'premium_annual',
    title: { ckb: 'پریمیۆمی ساڵانە', en: 'Premium Annual' },
    price: { ckb: '٣٩.٩٩ $ / ساڵ', en: '$39.99 / yr' },
    features: PLANS[1].features,
  },
];

export function PaywallScreen() {
  const { language, isRTL, strings, user, subscription, quota, selectPlan, setScreen } = useApp();
  const [saving, setSaving] = useState<SubscriptionTier | null>(null);
  const s = COMPANION_STRINGS;
  const activeTier: SubscriptionTier = subscription?.tier ?? 'free';
  const onboarding = !user?.onboardingCompleted;

  const choose = async (tier: SubscriptionTier) => {
    if (saving) return;
    setSaving(tier);
    await selectPlan(tier);
    setSaving(null);
  };

  return (
    <View style={styles.container}>
      <TopBar onBack={() => setScreen('voice')} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, isRTL && styles.rtlText]}>{strings.paywallTitle}</Text>
        <Text style={[styles.subtitle, isRTL && styles.rtlText]}>{strings.paywallSubtitle}</Text>

        {quota && (
          <View style={[styles.usageCard, isRTL && styles.rowRtl]}>
            <Text style={styles.usageLabel}>
              {s.dailyMessagesUsed[language]
                .replace('{used}', String(quota.usedToday))
                .replace('{limit}', String(quota.dailyLimit))}
            </Text>
          </View>
        )}

        {TIERS.map((plan) => {
          const isActive = activeTier === plan.tier;
          const isBusy = saving === plan.tier;
          return (
            <TouchableOpacity
              key={plan.tier}
              style={[styles.card, isActive ? styles.cardActive : styles.cardMuted]}
              onPress={() => void choose(plan.tier)}
              disabled={Boolean(saving) || plan.tier !== 'free'}
            >
              <View style={[styles.cardHeader, isRTL && styles.rowRtl]}>
                <View>
                  <Text style={[styles.planName, isRTL && styles.rtlText]}>
                    {plan.title[language]}
                  </Text>
                  <Text style={[styles.priceText, isRTL && styles.rtlText]}>
                    {plan.price[language]}
                  </Text>
                </View>
                <View style={[styles.stateBadge, isActive && styles.stateBadgeActive]}>
                  <Text style={[styles.stateText, isActive && styles.stateTextActive]}>
                    {isBusy
                      ? '...'
                      : plan.tier !== 'free'
                        ? language === 'ckb' ? 'بەم زووانە' : 'Coming soon'
                        : isActive
                          ? s.activePlan[language]
                          : s.selectPlan[language]}
                  </Text>
                </View>
              </View>
              {plan.features.map((feature, i) => (
                <Text key={i} style={[styles.feature, isRTL && styles.rtlText]}>
                  ✓ {feature[language]}
                </Text>
              ))}
            </TouchableOpacity>
          );
        })}

        <TouchableOpacity
          style={styles.cta}
          onPress={() => setScreen(onboarding ? 'checkin' : 'world')}
        >
          <Text style={styles.ctaText}>
            {onboarding ? s.continue[language] : strings.back}
          </Text>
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
  usageCard: {
    backgroundColor: colors.surfaceSoft,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  usageLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
    fontVariant: ['tabular-nums'],
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    gap: spacing.xs,
    borderWidth: 2,
  },
  cardActive: { borderColor: colors.primary },
  cardMuted: { borderColor: colors.border },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  planName: { fontSize: 18, fontWeight: '800', color: colors.text },
  priceText: { fontSize: 14, fontWeight: '700', color: colors.secondary, marginTop: 2 },
  stateBadge: {
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceSoft,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  stateBadgeActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  stateText: { fontSize: 12, fontWeight: '700', color: colors.text },
  stateTextActive: { color: '#FFFFFF' },
  feature: { fontSize: 14, color: colors.text, lineHeight: 21 },
  cta: {
    minHeight: 50,
    backgroundColor: COMPANION.world.themeColor,
    borderRadius: radii.pill,
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
  },
  ctaText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
