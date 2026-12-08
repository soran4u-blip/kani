import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  COMPANION_STRINGS,
  SupportedLanguage,
  VALLEY_STRINGS,
  WeeklyRecap,
} from '@kac/shared';
import { colors, radii, spacing } from '../theme/tokens';

interface Props {
  visible: boolean;
  onClose: () => void;
  language: SupportedLanguage;
  companionName: string;
  loadRecap: () => Promise<WeeklyRecap | null>;
}

const CATEGORY_LABELS: Record<string, { ckb: string; en: string }> = {
  goal: { ckb: 'ئامانج', en: 'Goals' },
  life_event: { ckb: 'ژیانی ڕۆژانە', en: 'Life' },
  preference: { ckb: 'حەز و ویست', en: 'Preferences' },
  pattern: { ckb: 'شێواز', en: 'Patterns' },
  note: { ckb: 'تێبینی', en: 'Notes' },
};

export function WeeklyRecapModal({
  visible,
  onClose,
  language,
  companionName,
  loadRecap,
}: Props) {
  const s = COMPANION_STRINGS;
  const isRTL = language === 'ckb';
  const [loading, setLoading] = useState(false);
  const [recap, setRecap] = useState<WeeklyRecap | null>(null);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    setLoading(true);
    loadRecap()
      .then((res) => {
        if (!cancelled) setRecap(res);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [visible, loadRecap]);

  const handleDownload = () => {
    if (!recap || Platform.OS !== 'web' || typeof document === 'undefined') return;
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 0, 1350);
    grad.addColorStop(0, '#F7F0E6');
    grad.addColorStop(0.55, '#E3EFE6');
    grad.addColorStop(1, '#2B6655');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1350);

    ctx.fillStyle = '#2B6655';
    ctx.textAlign = 'center';
    ctx.font = '800 54px "Plus Jakarta Sans", "Vazirmatn", sans-serif';
    ctx.fillText(s.weeklyTitle[language], 540, 140);

    ctx.fillStyle = '#58665F';
    ctx.font = '700 32px "Plus Jakarta Sans", "Vazirmatn", sans-serif';
    ctx.fillText(`${recap.weekStart} — ${recap.weekEnd}`, 540, 200);

    const boxes = [
      { label: s.weeklyVisits[language], val: String(recap.visitDays) },
      { label: s.weeklyMemories[language], val: String(recap.memoriesAdded) },
      { label: s.weeklyMessages[language], val: String(recap.messagesSent) },
      { label: s.weeklyRituals[language], val: String(recap.ritualsCompleted) },
    ];
    boxes.forEach((b, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 130 + col * 425;
      const y = 270 + row * 210;
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      ctx.fillRect(x, y, 395, 175);
      ctx.fillStyle = '#2B6655';
      ctx.font = '800 64px "Plus Jakarta Sans", "Vazirmatn", sans-serif';
      ctx.fillText(b.val, x + 197, y + 92);
      ctx.fillStyle = '#58665F';
      ctx.font = '700 26px "Plus Jakarta Sans", "Vazirmatn", sans-serif';
      ctx.fillText(b.label, x + 197, y + 142);
    });

    ctx.fillStyle = '#1B2621';
    ctx.font = 'italic 600 40px "Plus Jakarta Sans", "Vazirmatn", sans-serif';
    const words = `“${recap.reflection}”`.split(' ');
    let line = '';
    let y = 790;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > 860) {
        ctx.fillText(line, 540, y);
        line = w;
        y += 56;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 540, y);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 34px "Plus Jakarta Sans", "Vazirmatn", sans-serif';
    ctx.fillText(companionName, 540, 1260);

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `hawre-week-${recap.weekEnd}.png`;
    a.click();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={[styles.headerRow, isRTL && styles.rowRtl]}>
            <Text style={styles.eyebrow}>{s.weeklyTitle[language]}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
          </View>

          {loading ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator color={colors.primary} />
            </View>
          ) : recap ? (
            <>
              <Text style={styles.dateRange}>
                {recap.weekStart} — {recap.weekEnd}
              </Text>

              <View style={styles.grid}>
                <View style={styles.statCard}>
                  <Text style={styles.statValue}>{recap.visitDays}</Text>
                  <Text style={styles.statLabel}>{s.weeklyVisits[language]}</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statValue}>{recap.memoriesAdded}</Text>
                  <Text style={styles.statLabel}>{s.weeklyMemories[language]}</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statValue}>{recap.messagesSent}</Text>
                  <Text style={styles.statLabel}>{s.weeklyMessages[language]}</Text>
                </View>
                <View style={styles.statCard}>
                  <Text style={styles.statValue}>{recap.ritualsCompleted}</Text>
                  <Text style={styles.statLabel}>{s.weeklyRituals[language]}</Text>
                </View>
              </View>

              {recap.topCategories.length > 0 && (
                <View style={[styles.themesRow, isRTL && styles.rowRtl]}>
                  <Text style={styles.themeTitle}>{s.weeklyTopFocus[language]}:</Text>
                  <Text style={styles.themeItems}>
                    {recap.topCategories
                      .map((c) => `${(CATEGORY_LABELS[c.category]?.[language] ?? c.category)} (${c.count})`)
                      .join(' · ')}
                  </Text>
                </View>
              )}

              <View style={styles.reflectionCard}>
                <Text style={[styles.reflectionText, isRTL && styles.rtlText]}>
                  “{recap.reflection}”
                </Text>
              </View>

              <View style={[styles.actions, isRTL && styles.rowRtl]}>
                {Platform.OS === 'web' && (
                  <TouchableOpacity style={styles.primaryBtn} onPress={handleDownload}>
                    <Text style={styles.primaryText}>{s.weeklyDownload[language]}</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity style={styles.secondaryBtn} onPress={onClose}>
                  <Text style={styles.secondaryText}>{VALLEY_STRINGS.close[language]}</Text>
                </TouchableOpacity>
              </View>
            </>
          ) : null}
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
  loadingWrap: { paddingVertical: spacing.xl, alignItems: 'center' },
  dateRange: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textMuted,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  statCard: {
    width: '48%',
    backgroundColor: '#EEF5F0',
    borderRadius: radii.md,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.primary,
    fontVariant: ['tabular-nums'],
  },
  statLabel: { fontSize: 12, fontWeight: '700', color: colors.textMuted, marginTop: 2 },
  themesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' },
  themeTitle: { fontSize: 12, fontWeight: '800', color: colors.text },
  themeItems: { fontSize: 12, fontWeight: '600', color: colors.primary },
  reflectionCard: {
    backgroundColor: colors.bg,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  reflectionText: { fontSize: 14, fontStyle: 'italic', color: colors.text, lineHeight: 22 },
  rtlText: { textAlign: 'right', writingDirection: 'rtl' },
  actions: { flexDirection: 'row', gap: spacing.sm },
  primaryBtn: {
    flex: 1,
    minHeight: 46,
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  primaryText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  secondaryBtn: {
    flex: 1,
    minHeight: 46,
    backgroundColor: colors.surfaceSoft,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  secondaryText: { color: colors.text, fontSize: 13, fontWeight: '700' },
});
