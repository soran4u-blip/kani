import React, { useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  COMPANION_STRINGS,
  MemoryRecord,
  PlanItem,
  READING_ARCHETYPES,
  SpiritAccessoryId,
  SpiritColorId,
  SupportedLanguage,
  VALLEY_STRINGS,
  VibeCardSnapshot,
  VibeCompareResult,
  VibeDimensionId,
  compareVibes,
  computeVibeDimensions,
  decodeVibeCode,
  encodeVibeCode,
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
  const [tab, setTab] = useState<'card' | 'compare'>('card');
  const [copied, setCopied] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [friendCodeInput, setFriendCodeInput] = useState('');
  const [compareError, setCompareError] = useState<string | null>(null);
  const [compareResult, setCompareResult] = useState<VibeCompareResult | null>(null);

  const s = COMPANION_STRINGS;
  const isRTL = language === 'ckb';
  const now = new Date();
  const season = seasonFor(now);
  const time = timeOfDayFor(now);
  const archetype = isReadingArchetype(archetypeId) ? READING_ARCHETYPES[archetypeId] : null;
  const colorPalette = spiritColorFor(spiritColor);
  const energy = today ? valleyEnergyFor(today.stats) : 25;
  const line =
    today?.moment.line ?? (isRTL ? 'هەنگاوی بچووکیش هەر هەنگاوە.' : 'A small step is still a step.');

  const dimensions = useMemo(
    () =>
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
      }),
    [today?.dimensions, today?.stats, archetypeId, memories, planItems],
  );

  const mySnapshot = useMemo<VibeCardSnapshot>(() => {
    const scores = Object.fromEntries(dimensions.map((d) => [d.id, d.score])) as Record<
      VibeDimensionId,
      number
    >;
    return {
      userName: userName || (isRTL ? 'تۆ' : 'You'),
      companionName,
      archetype: archetypeId,
      spiritColor,
      scores,
    };
  }, [dimensions, userName, companionName, archetypeId, spiritColor, isRTL]);

  const myVibeCode = useMemo(() => encodeVibeCode(mySnapshot), [mySnapshot]);

  const handleCopy = async () => {
    const caption = `${companionName} · ${line}\n${userName} — ${VALLEY_STRINGS.seasons[season][language]}`;
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(caption).catch(() => undefined);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCopyCode = async () => {
    if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(myVibeCode).catch(() => undefined);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const handleCompare = () => {
    const decoded = decodeVibeCode(friendCodeInput);
    if (!decoded) {
      setCompareError(s.invalidVibeCode[language]);
      setCompareResult(null);
      return;
    }
    setCompareError(null);
    setCompareResult(compareVibes(mySnapshot, decoded, language));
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
    grad.addColorStop(0.55, time === 'night' ? '#1E3A47' : '#DFECE2');
    grad.addColorStop(1, colorPalette.body);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1350);

    // Mountain silhouette at bottom
    ctx.fillStyle = time === 'night' ? '#233D48' : '#85A48B';
    ctx.beginPath();
    ctx.moveTo(0, 1350);
    ctx.lineTo(0, 1140);
    ctx.lineTo(260, 960);
    ctx.lineTo(540, 1070);
    ctx.lineTo(840, 930);
    ctx.lineTo(1080, 1060);
    ctx.lineTo(1080, 1350);
    ctx.closePath();
    ctx.fill();

    // Spirit emblem circle
    ctx.fillStyle = colorPalette.head;
    ctx.beginPath();
    ctx.arc(540, 320, 125, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = colorPalette.mantle;
    ctx.beginPath();
    ctx.ellipse(540, 450, 118, 54, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(496, 308, 26, 0, Math.PI * 2);
    ctx.arc(584, 308, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#18221E';
    ctx.beginPath();
    ctx.arc(498, 308, 13, 0, Math.PI * 2);
    ctx.arc(582, 308, 13, 0, Math.PI * 2);
    ctx.fill();

    const fg = time === 'night' ? '#F8FAFC' : '#1E2D24';
    ctx.fillStyle = fg;
    ctx.textAlign = 'center';
    ctx.font = '700 38px "Plus Jakarta Sans", "Vazirmatn", sans-serif';
    ctx.fillText(
      `${VALLEY_STRINGS.seasons[season][language]} · ${VALLEY_STRINGS.times[time][language]}`,
      540,
      115,
    );

    ctx.font = '800 64px "Plus Jakarta Sans", "Vazirmatn", sans-serif';
    ctx.fillText(companionName, 540, 580);

    if (archetype) {
      ctx.font = '600 30px "Plus Jakarta Sans", "Vazirmatn", sans-serif';
      ctx.fillText(`${archetype.emoji} ${archetype.name[language]}`, 540, 635);
    }

    ctx.font = 'italic 600 36px "Plus Jakarta Sans", "Vazirmatn", sans-serif';
    const words = `“${line}”`.split(' ');
    let row = '';
    let y = 710;
    const quoteLines: string[] = [];
    for (const w of words) {
      const test = row ? `${row} ${w}` : w;
      if (ctx.measureText(test).width > 860 && quoteLines.length < 2) {
        quoteLines.push(row);
        row = w;
      } else {
        row = test;
      }
    }
    if (row) quoteLines.push(row);
    for (const qLine of quoteLines.slice(0, 2)) {
      ctx.fillText(qLine, 540, y);
      y += 48;
    }

    // 5 Vibe Dimensions panel
    ctx.fillStyle = time === 'night' ? 'rgba(18, 33, 46, 0.72)' : 'rgba(255, 255, 255, 0.78)';
    ctx.beginPath();
    ctx.roundRect(110, 820, 860, 360, 28);
    ctx.fill();

    let barY = 885;
    for (const dim of dimensions) {
      ctx.fillStyle = fg;
      ctx.textAlign = 'left';
      ctx.font = '700 28px "Plus Jakarta Sans", "Vazirmatn", sans-serif';
      ctx.fillText(`${dim.emoji} ${dim.label[language]}`, 150, barY + 10);

      // Track
      ctx.fillStyle = time === 'night' ? 'rgba(255,255,255,0.16)' : 'rgba(24, 34, 30, 0.1)';
      ctx.beginPath();
      ctx.roundRect(380, barY - 12, 460, 24, 12);
      ctx.fill();

      // Fill
      ctx.fillStyle = dim.color;
      ctx.beginPath();
      ctx.roundRect(380, barY - 12, Math.max(24, (460 * dim.score) / 100), 24, 12);
      ctx.fill();

      // Score
      ctx.fillStyle = fg;
      ctx.textAlign = 'right';
      ctx.font = '800 28px "Plus Jakarta Sans", "Vazirmatn", sans-serif';
      ctx.fillText(String(dim.score), 925, barY + 10);

      barY += 60;
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = '700 32px "Plus Jakarta Sans", "Vazirmatn", sans-serif';
    ctx.fillText(
      `${userName}  ·  ${s.energyLabel[language].replace('{n}', String(energy))}`,
      540,
      1275,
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
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} accessibilityLabel="Close">
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.modeTabs, isRTL && styles.rowRtl]}>
            <TouchableOpacity
              style={[styles.modeTab, tab === 'card' && styles.modeTabActive]}
              onPress={() => setTab('card')}
            >
              <Text style={[styles.modeTabText, tab === 'card' && styles.modeTabTextActive]}>
                {s.vibeTabCard[language]}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modeTab, tab === 'compare' && styles.modeTabActive]}
              onPress={() => setTab('compare')}
            >
              <Text style={[styles.modeTabText, tab === 'compare' && styles.modeTabTextActive]}>
                {s.vibeTabCompare[language]}
              </Text>
            </TouchableOpacity>
          </View>

          {tab === 'card' ? (
            <>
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
                        <Text style={[styles.dimLabel, isRTL && styles.rtlText]} numberOfLines={1}>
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
            </>
          ) : (
            <ScrollView
              style={styles.cardScroll}
              contentContainerStyle={styles.compareBody}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.compareBlock}>
                <Text style={[styles.dimensionsTitle, isRTL && styles.rtlText]}>
                  {s.vibeShareCodeLabel[language]}
                </Text>
                <Text style={styles.codeBox} numberOfLines={2} selectable>
                  {myVibeCode}
                </Text>
                <TouchableOpacity style={styles.secondaryBtn} onPress={handleCopyCode}>
                  <Text style={styles.secondaryText}>
                    {copiedCode ? s.vibeCodeCopied[language] : s.copyVibeCode[language]}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.compareBlock}>
                <TextInput
                  value={friendCodeInput}
                  onChangeText={setFriendCodeInput}
                  placeholder={s.friendCodePlaceholder[language]}
                  placeholderTextColor={colors.textMuted}
                  style={[styles.codeInput, isRTL && styles.rtlText]}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <TouchableOpacity style={styles.primaryBtn} onPress={handleCompare}>
                  <Text style={styles.primaryText}>{s.compareButton[language]}</Text>
                </TouchableOpacity>
                {compareError && (
                  <Text style={[styles.errorText, isRTL && styles.rtlText]}>{compareError}</Text>
                )}
              </View>

              {compareResult && (
                <View style={styles.resultBox}>
                  <Text style={[styles.resonanceTitle, isRTL && styles.rtlText]}>
                    {s.resonanceLabel[language].replace('{n}', String(compareResult.resonance))}
                  </Text>
                  <Text style={[styles.resultMeta, isRTL && styles.rtlText]}>
                    {mySnapshot.userName} ({mySnapshot.companionName}) ·{' '}
                    {compareResult.friend.userName} ({compareResult.friend.companionName})
                  </Text>
                  <Text style={[styles.resultSummary, isRTL && styles.rtlText]}>
                    {compareResult.summary}
                  </Text>

                  <View style={styles.compareBars}>
                    {dimensions.map((dim) => {
                      const mineScore = dim.score;
                      const friendScore = compareResult.friend.scores[dim.id] ?? 50;
                      return (
                        <View key={dim.id} style={styles.compareDimItem}>
                          <View style={[styles.compareDimHead, isRTL && styles.rowRtl]}>
                            <Text style={styles.dimLabel} numberOfLines={1}>
                              {dim.emoji} {dim.label[language]}
                            </Text>
                            <Text style={styles.compareNums}>
                              {mineScore} / {friendScore}
                            </Text>
                          </View>
                          <View style={styles.dimTrack}>
                            <View
                              style={[
                                styles.dimFill,
                                {
                                  width: `${mineScore}%` as `${number}%`,
                                  backgroundColor: dim.color,
                                },
                              ]}
                            />
                          </View>
                          <View style={styles.dimTrack}>
                            <View
                              style={[
                                styles.dimFill,
                                {
                                  width: `${friendScore}%` as `${number}%`,
                                  backgroundColor: '#7C8B84',
                                },
                              ]}
                            />
                          </View>
                        </View>
                      );
                    })}
                  </View>
                </View>
              )}
            </ScrollView>
          )}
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
    gap: spacing.sm + 2,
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
  modeTabs: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceSoft,
    borderRadius: radii.md,
    padding: 4,
    gap: 4,
  },
  modeTab: {
    flex: 1,
    minHeight: 44,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  modeTabActive: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modeTabText: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  modeTabTextActive: { color: colors.primary, fontWeight: '700' },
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
  statValue: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.primary,
    fontVariant: ['tabular-nums'],
  },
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
    width: 90,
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
    minHeight: 44,
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  primaryText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  secondaryBtn: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    backgroundColor: colors.surfaceSoft,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  secondaryText: { color: colors.text, fontSize: 14, fontWeight: '700' },
  compareBody: { gap: spacing.md, paddingBottom: 4 },
  compareBlock: { gap: 8 },
  codeBox: {
    backgroundColor: colors.bg,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 10,
    fontSize: 12,
    fontWeight: '600',
    color: colors.text,
  },
  codeInput: {
    minHeight: 44,
    backgroundColor: colors.bg,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    fontSize: 13,
    color: colors.text,
  },
  errorText: { fontSize: 12, fontWeight: '600', color: colors.danger },
  resultBox: {
    backgroundColor: '#EAF3EC',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm + 2,
    gap: 8,
  },
  resonanceTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.primary,
    fontVariant: ['tabular-nums'],
  },
  resultMeta: { fontSize: 12, fontWeight: '700', color: colors.secondary },
  resultSummary: { fontSize: 13, color: colors.text, lineHeight: 19 },
  compareBars: { gap: 8, marginTop: 4 },
  compareDimItem: { gap: 4 },
  compareDimHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  compareNums: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
    fontVariant: ['tabular-nums'],
  },
});
