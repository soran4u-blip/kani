import React, { useState } from 'react';
import { Modal, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import {
  COMPANION_STRINGS,
  MemoryRecord,
  PlanItem,
  READING_ARCHETYPES,
  SpiritAccessoryId,
  SpiritColorId,
  SupportedLanguage,
  VALLEY_STRINGS,
  computeVibeDimensions,
  isReadingArchetype,
  seasonFor,
  spiritColorFor,
  timeOfDayFor,
  valleyEnergyFor,
} from '@kac/shared';
import type { TodayResponse } from '../services/api';
import { colors, radii, spacing } from '../theme/tokens';
import { SpiritView } from './valley/SpiritView';

interface Props {
  visible: boolean;
  onClose: () => void;
  companionName: string;
  userName: string;
  archetypeId?: string;
  accessory: SpiritAccessoryId;
  spiritColor: SpiritColorId;
  language: SupportedLanguage;
  today: TodayResponse | null;
  memories?: MemoryRecord[];
  planItems?: PlanItem[];
}

export function VibeCardModal({
  visible,
  onClose,
  companionName,
  userName,
  archetypeId,
  accessory,
  spiritColor,
  language,
  today,
  memories = [],
  planItems = [],
}: Props) {
  const [copied, setCopied] = useState(false);
  const s = COMPANION_STRINGS;
  const isRTL = language === 'ckb';
  const now = new Date();
  const season = seasonFor(now);
  const time = timeOfDayFor(now);
  const archetype = isReadingArchetype(archetypeId) ? READING_ARCHETYPES[archetypeId] : null;
  const colorPalette = spiritColorFor(spiritColor);
  const energy = today ? valleyEnergyFor(today.stats) : 25;
  const line = today?.moment.line ?? (isRTL ? 'هەنگاوی بچووکیش هەر هەنگاوە.' : 'A small step is still a step.');
  const dimensions =
    today?.dimensions ??
    computeVibeDimensions({
      archetype: archetypeId,
      stats: today?.stats ?? {
        journalEntries: 0,
        visitDays: 1,
        goals: memories.filter((m) => m.isActive && m.category === 'goal').length,
        memories: memories.filter((m) => m.isActive).length,
      },
      memories,
      planItems,
    });

  const handleCopy = async () => {
    const caption = `${companionName} · ${line}\n${userName} — ${VALLEY_STRINGS.seasons[season][language]}`;
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(caption).catch(() => undefined);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownloadPng = () => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Warm Zagros gradient backdrop
    const grad = ctx.createLinearGradient(0, 0, 0, 1350);
    grad.addColorStop(0, time === 'night' ? '#12212E' : '#F4ECE0');
    grad.addColorStop(0.6, time === 'night' ? '#1E3A47' : '#DFECE2');
    grad.addColorStop(1, colorPalette.body);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1350);

    // Mountain silhouette at bottom
    ctx.fillStyle = time === 'night' ? '#233D48' : '#85A48B';
    ctx.beginPath();
    ctx.moveTo(0, 1350);
    ctx.lineTo(0, 1020);
    ctx.lineTo(260, 820);
    ctx.lineTo(540, 960);
    ctx.lineTo(840, 770);
    ctx.lineTo(1080, 940);
    ctx.lineTo(1080, 1350);
    ctx.closePath();
    ctx.fill();

    // Spirit emblem circle
    ctx.fillStyle = colorPalette.head;
    ctx.beginPath();
    ctx.arc(540, 460, 155, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = colorPalette.mantle;
    ctx.beginPath();
    ctx.ellipse(540, 620, 145, 70, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(485, 445, 32, 0, Math.PI * 2);
    ctx.arc(595, 445, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#18221E';
    ctx.beginPath();
    ctx.arc(488, 445, 16, 0, Math.PI * 2);
    ctx.arc(592, 445, 16, 0, Math.PI * 2);
    ctx.fill();

    const fg = time === 'night' ? '#F8FAFC' : '#1E2D24';
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.font = '700 44px "Plus Jakarta Sans", "Vazirmatn", sans-serif';
    ctx.fillText(
      `${VALLEY_STRINGS.seasons[season][language]} · ${VALLEY_STRINGS.times[time][language]}`,
      540,
      140,
    );

    ctx.font = '800 72px "Plus Jakarta Sans", "Vazirmatn", sans-serif';
    ctx.fillText(companionName, 540, 780);

    if (archetype) {
      ctx.font = '600 34px "Plus Jakarta Sans", "Vazirmatn", sans-serif';
      ctx.fillText(`${archetype.emoji} ${archetype.name[language]}`, 540, 845);
    }

    ctx.font = 'italic 600 42px "Plus Jakarta Sans", "Vazirmatn", sans-serif';
    const words = `“${line}”`.split(' ');
    let row = '';
    let y = 960;
    for (const w of words) {
      const test = row ? `${row} ${w}` : w;
      if (ctx.measureText(test).width > 860) {
        ctx.fillText(row, 540, y);
        row = w;
        y += 58;
      } else {
        row = test;
      }
    }
    if (row) ctx.fillText(row, 540, y);

    ctx.font = '700 32px "Plus Jakarta Sans", "Vazirmatn", sans-serif';
    ctx.fillText(
      `${userName}  ·  ${s.energyLabel[language].replace('{n}', String(energy))}`,
      540,
      1250,
    );

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `hawre-valley-${now.toISOString().slice(0, 10)}.png`;
    a.click();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={[styles.headerRow, isRTL && styles.rowRtl]}>
            <Text style={styles.eyebrow}>{s.vibeCardTitle[language]}</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.cardScroll} showsVerticalScrollIndicator={false}>
            <View style={styles.poster}>
              <Text style={styles.posterMeta}>
                {VALLEY_STRINGS.seasons[season][language]} · {VALLEY_STRINGS.times[time][language]}
              </Text>
              <SpiritView
                size="lg"
                mood="celebrate"
                accessory={accessory}
                spiritColor={spiritColor}
              />
              <Text style={styles.posterName}>{companionName}</Text>
              {archetype && (
                <Text style={styles.posterArchetype}>
                  {archetype.emoji} {archetype.name[language]}
                </Text>
              )}
              <Text style={[styles.posterLine, isRTL && styles.rtlText]}>“{line}”</Text>
              <View style={styles.statsRow}>
                <View style={styles.statBox}>
                  <Text style={styles.statValue}>{today?.stats.memories ?? 0}</Text>
                  <Text style={styles.statLabel}>
                    {isRTL ? 'یادەوەری' : 'Memories'}
                  </Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statValue}>{today?.stats.visitDays ?? 1}</Text>
                  <Text style={styles.statLabel}>
                    {isRTL ? 'ڕۆژ' : 'Visits'}
                  </Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statValue}>{energy}</Text>
                  <Text style={styles.statLabel}>
                    {isRTL ? 'وزە' : 'Energy'}
                  </Text>
                </View>
              </View>

              <View style={styles.dimensionsSection}>
                <Text style={[styles.dimensionsTitle, isRTL && styles.rtlText]}>
                  {s.vibeDimensionsTitle[language]}
                </Text>
                {dimensions.map((dim) => (
                  <View key={dim.id} style={[styles.dimRow, isRTL && styles.rowRtl]}>
                    <Text
                      style={[styles.dimLabel, isRTL && styles.rtlText]}
                      numberOfLines={1}
                    >
                      {dim.emoji} {dim.label[language]}
                    </Text>
                    <View style={styles.dimTrack}>
                      <View
                        style={[
                          styles.dimFill,
                          {
                            width: `${dim.score}%` as `${number}%`,
                            backgroundColor: dim.color,
                          },
                        ]}
                      />
                    </View>
                    <Text style={styles.dimScore}>{dim.score}</Text>
                  </View>
                ))}
              </View>
            </View>
          </ScrollView>

          <View style={[styles.actions, isRTL && styles.rowRtl]}>
            {Platform.OS === 'web' && (
              <TouchableOpacity style={styles.primaryBtn} onPress={handleDownloadPng}>
                <Text style={styles.primaryText}>{s.downloadCard[language]}</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.secondaryBtn} onPress={handleCopy}>
              <Text style={styles.secondaryText}>
                {copied ? s.copied[language] : s.copyThought[language]}
              </Text>
            </TouchableOpacity>
          </View>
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
    maxWidth: 420,
    maxHeight: '90%',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    gap: spacing.md,
  },
  cardScroll: { flexShrink: 1 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowRtl: { flexDirection: 'row-reverse' },
  eyebrow: { fontSize: 13, fontWeight: '800', color: colors.secondary },
  closeBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { fontSize: 16, fontWeight: '700', color: colors.textMuted },
  poster: {
    backgroundColor: '#EAF3EC',
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    alignItems: 'center',
    gap: 8,
  },
  posterMeta: { fontSize: 12, fontWeight: '700', color: colors.textMuted },
  posterName: { fontSize: 22, fontWeight: '800', color: colors.text, marginTop: 4 },
  posterArchetype: { fontSize: 14, fontWeight: '700', color: colors.primary },
  posterLine: {
    fontSize: 15,
    fontStyle: 'italic',
    color: colors.text,
    textAlign: 'center',
    lineHeight: 22,
    marginVertical: 4,
  },
  rtlText: { writingDirection: 'rtl' },
  statsRow: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-around',
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: 'rgba(43, 102, 85, 0.14)',
  },
  statBox: { alignItems: 'center' },
  statValue: { fontSize: 18, fontWeight: '800', color: colors.primary, fontVariant: ['tabular-nums'] },
  statLabel: { fontSize: 11, fontWeight: '600', color: colors.textMuted },
  dimensionsSection: {
    width: '100%',
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: 'rgba(43, 102, 85, 0.14)',
    gap: 6,
  },
  dimensionsTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.secondary,
    marginBottom: 2,
  },
  dimRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dimLabel: {
    width: 86,
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
  },
  dimTrack: {
    flex: 1,
    height: 7,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    overflow: 'hidden',
  },
  dimFill: {
    height: '100%',
    borderRadius: 4,
  },
  dimScore: {
    width: 24,
    textAlign: 'right',
    fontSize: 12,
    fontWeight: '800',
    color: colors.primary,
    fontVariant: ['tabular-nums'],
  },
  actions: { flexDirection: 'row', gap: spacing.sm },
  primaryBtn: {
    flex: 1,
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingVertical: 12,
    alignItems: 'center',
  },
  primaryText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  secondaryBtn: {
    flex: 1,
    backgroundColor: colors.surfaceSoft,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 12,
    alignItems: 'center',
  },
  secondaryText: { color: colors.text, fontSize: 14, fontWeight: '700' },
});
