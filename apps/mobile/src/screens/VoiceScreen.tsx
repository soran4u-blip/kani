import React, { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { COMPANION, COMPANION_STRINGS, DEFAULT_VOICE_ID, VOICE_OPTIONS } from '@kac/shared';
import { SpiritView } from '../components/valley/SpiritView';
import { TopBar } from '../components/TopBar';
import { useApp } from '../context/AppContext';
import { checkinsSupported } from '../services/checkins';
import { colors, radii, spacing } from '../theme/tokens';

const CHECKIN_HOURS = [9, 13, 18, 20, 22];
const hourLabel = (h: number) => `${String(h).padStart(2, '0')}:00`;

/**
 * Choosing the companion's voice. During onboarding it leads on to the plans;
 * afterwards it is the settings screen, with the name, spoken replies and the
 * daily check-in time too.
 */
export function VoiceScreen() {
  const {
    language,
    isRTL,
    strings,
    user,
    companionName,
    accessory,
    spiritColor,
    saveCompanionSettings,
    speak,
    speaking,
    speakReplies,
    toggleSpeakReplies,
    setScreen,
  } = useApp();
  const [voiceId, setVoiceId] = useState(user?.voiceId ?? DEFAULT_VOICE_ID);
  const settings = Boolean(user?.onboardingCompleted);
  const s = COMPANION_STRINGS;
  const t = (text: { ckb: string; en: string }) => text[language].replace('{name}', companionName);

  const choose = (id: string) => {
    setVoiceId(id);
    speak(t(s.voiceSample), id);
    void saveCompanionSettings({ voiceId: id });
  };

  return (
    <View style={styles.container}>
      <TopBar
        title={settings ? s.settingsTitle[language] : undefined}
        onBack={() => setScreen(settings ? 'world' : 'name')}
      />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <SpiritView size={settings ? 'sm' : 'lg'} mood={speaking ? 'speaking' : 'idle'} accessory={accessory} spiritColor={spiritColor} />
        </View>

        {settings && (
          <TouchableOpacity style={[styles.row, isRTL && styles.rowRtl]} onPress={() => setScreen('name')}>
            <Text style={styles.rowLabel}>{s.nameTitle[language]}</Text>
            <Text style={styles.rowValue}>{companionName}</Text>
          </TouchableOpacity>
        )}

        <Text style={[styles.title, settings && styles.sectionTitle, isRTL && styles.rtl]}>
          {t(s.voiceTitle)}
        </Text>
        {!settings && <Text style={[styles.subtitle, isRTL && styles.rtl]}>{s.voiceSubtitle[language]}</Text>}

        {VOICE_OPTIONS.map((option) => {
          const selected = option.id === voiceId;
          return (
            <TouchableOpacity
              key={option.id}
              style={[styles.option, selected && styles.optionSelected, isRTL && styles.rowRtl]}
              onPress={() => choose(option.id)}
            >
              <View style={styles.optionText}>
                <Text style={[styles.optionName, isRTL && styles.rtlText]}>{option.name[language]}</Text>
                <Text style={[styles.optionDesc, isRTL && styles.rtlText]}>{option.description[language]}</Text>
              </View>
              <Text style={styles.listen}>▶ {s.voiceListen[language]}</Text>
            </TouchableOpacity>
          );
        })}

        {settings && (
          <>
            <View style={[styles.row, isRTL && styles.rowRtl]}>
              <Text style={styles.rowLabel}>{s.speakReplies[language]}</Text>
              <Switch value={speakReplies} onValueChange={toggleSpeakReplies} />
            </View>

            <Text style={[styles.sectionTitle, isRTL && styles.rtl]}>{s.checkinTime[language]}</Text>
            <Text style={[styles.subtitle, isRTL && styles.rtl]}>{t(s.checkinHelp)}</Text>
            <View style={[styles.chips, isRTL && styles.rowRtl]}>
              <TouchableOpacity
                style={[styles.chip, !user?.notificationsEnabled && styles.chipSelected]}
                onPress={() => saveCompanionSettings({ notificationsEnabled: false })}
              >
                <Text style={[styles.chipText, !user?.notificationsEnabled && styles.chipTextSelected]}>
                  {s.off[language]}
                </Text>
              </TouchableOpacity>
              {CHECKIN_HOURS.map((h) => {
                const on = Boolean(user?.notificationsEnabled) && user?.checkinHour === h;
                return (
                  <TouchableOpacity
                    key={h}
                    style={[styles.chip, on && styles.chipSelected]}
                    onPress={() => saveCompanionSettings({ notificationsEnabled: true, checkinHour: h })}
                  >
                    <Text style={[styles.chipText, on && styles.chipTextSelected]}>{hourLabel(h)}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            {!checkinsSupported && (
              <Text style={[styles.note, isRTL && styles.rtl]}>
                {language === 'ckb'
                  ? 'پرسینەوە تەنها لە ئەپی مۆبایلدا دەنێردرێت.'
                  : 'Check-ins are sent by the phone app only.'}
              </Text>
            )}
          </>
        )}

        {!settings && (
          <TouchableOpacity style={styles.cta} onPress={() => setScreen('paywall')}>
            <Text style={styles.ctaText}>{s.continue[language]}</Text>
          </TouchableOpacity>
        )}
        {settings && (
          <TouchableOpacity style={styles.cta} onPress={() => setScreen('world')}>
            <Text style={styles.ctaText}>{strings.back}</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.sm },
  hero: { alignItems: 'center', marginBottom: spacing.sm },
  title: { fontSize: 24, fontWeight: '800', color: colors.text, textAlign: 'center' },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: colors.text, marginTop: spacing.sm },
  subtitle: { fontSize: 14, color: colors.textMuted, textAlign: 'center', lineHeight: 21, marginBottom: 4 },
  rtl: { writingDirection: 'rtl' },
  rtlText: { textAlign: 'right', writingDirection: 'rtl' },
  rowRtl: { flexDirection: 'row-reverse' },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  optionSelected: { borderColor: COMPANION.world.themeColor, borderWidth: 2 },
  optionText: { flex: 1, gap: 2 },
  optionName: { fontSize: 16, fontWeight: '800', color: colors.text },
  optionDesc: { fontSize: 13, color: colors.textMuted },
  listen: { fontSize: 13, fontWeight: '700', color: COMPANION.world.themeColor },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
  },
  rowLabel: { fontSize: 14, fontWeight: '700', color: colors.text },
  rowValue: { fontSize: 15, fontWeight: '800', color: COMPANION.world.themeColor },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chipSelected: { backgroundColor: COMPANION.world.themeColor, borderColor: COMPANION.world.themeColor },
  chipText: { fontSize: 14, fontWeight: '700', color: colors.text },
  chipTextSelected: { color: '#FFFFFF' },
  note: { fontSize: 12, color: colors.textMuted },
  cta: {
    backgroundColor: COMPANION.world.themeColor,
    borderRadius: radii.pill,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  ctaText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
