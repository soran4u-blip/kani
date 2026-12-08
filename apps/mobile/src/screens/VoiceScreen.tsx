import React, { useState } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  COMPANION,
  COMPANION_STRINGS,
  DEFAULT_VOICE_ID,
  VOICE_OPTIONS,
  checkinMessageFor,
} from '@kac/shared';
import { PWAInstallButton } from '../components/PWAInstallBanner';
import { SpiritView } from '../components/valley/SpiritView';
import { TopBar } from '../components/TopBar';
import { useApp } from '../context/AppContext';
import {
  checkinsSupported,
  isWebNotificationsSupported,
  sendTestCheckinNotification,
  webNotificationPermission,
} from '../services/checkins';
import { colors, radii, spacing } from '../theme/tokens';

const CHECKIN_HOURS = [9, 13, 18, 20, 22];
const hourLabel = (h: number) => `${String(h).padStart(2, '0')}:00`;

export function VoiceScreen() {
  const {
    language,
    isRTL,
    strings,
    user,
    memories,
    today,
    companionName,
    accessory,
    spiritColor,
    quota,
    subscription,
    saveCompanionSettings,
    claimAccount,
    signOut,
    speak,
    speaking,
    speakReplies,
    toggleSpeakReplies,
    weatherOn,
    setWeatherOn,
    setScreen,
  } = useApp();
  const [weatherNote, setWeatherNote] = useState<string | null>(null);
  const [weatherBusy, setWeatherBusy] = useState(false);

  const toggleWeather = async (on: boolean) => {
    setWeatherBusy(true);
    setWeatherNote(null);
    const ok = await setWeatherOn(on);
    setWeatherBusy(false);
    if (on && !ok) setWeatherNote(COMPANION_STRINGS.weatherDenied[language]);
  };
  const [voiceId, setVoiceId] = useState(user?.voiceId ?? DEFAULT_VOICE_ID);
  const [claimEmail, setClaimEmail] = useState('');
  const [claimPassword, setClaimPassword] = useState('');
  const [claimStatus, setClaimStatus] = useState<string | null>(null);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [claiming, setClaiming] = useState(false);

  const settings = Boolean(user?.onboardingCompleted);
  const s = COMPANION_STRINGS;
  const t = (text: { ckb: string; en: string }) => text[language].replace('{name}', companionName);
  const webPerm = webNotificationPermission();

  const choose = (id: string) => {
    setVoiceId(id);
    speak(t(s.voiceSample), id);
    void saveCompanionSettings({ voiceId: id });
  };

  const handleClaim = async () => {
    if (claiming) return;
    setClaimError(null);
    setClaimStatus(null);
    setClaiming(true);
    const err = await claimAccount(claimEmail.trim(), claimPassword);
    setClaiming(false);
    if (err) {
      setClaimError(err);
    } else {
      setClaimEmail('');
      setClaimPassword('');
      setClaimStatus(s.accountClaimed[language]);
    }
  };

  const handlePreviewCheckin = async () => {
    const msg = checkinMessageFor({
      companionName,
      userName: user?.displayName ?? '',
      memories,
      activity: today?.moment.activity,
      language,
      day: new Date().toISOString().slice(0, 10),
    });
    await sendTestCheckinNotification(msg.title, msg.body);
  };

  return (
    <View style={styles.container}>
      <TopBar
        title={settings ? s.settingsTitle[language] : undefined}
        onBack={() => setScreen(settings ? 'world' : 'name')}
      />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <SpiritView
            size={settings ? 'sm' : 'lg'}
            mood={speaking ? 'speaking' : 'idle'}
            accessory={accessory}
            spiritColor={spiritColor}
          />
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

            <View style={[styles.row, isRTL && styles.rowRtl]}>
              <Text style={styles.rowLabel}>{s.weatherSetting[language]}</Text>
              <Switch
                value={weatherOn}
                disabled={weatherBusy}
                onValueChange={(on) => void toggleWeather(on)}
              />
            </View>
            <Text style={[styles.note, isRTL && styles.rtl]}>{weatherNote ?? t(s.weatherHelp)}</Text>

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

            {Platform.OS === 'web' && isWebNotificationsSupported && (
              <View style={styles.card}>
                <Text style={[styles.note, isRTL && styles.rtlText]}>
                  {webPerm === 'granted' ? s.webNotifyGranted[language] : s.webNotifyEnable[language]}
                </Text>
                <TouchableOpacity style={styles.secondaryBtn} onPress={() => void handlePreviewCheckin()}>
                  <Text style={styles.secondaryBtnText}>{s.testCheckinNow[language]}</Text>
                </TouchableOpacity>
              </View>
            )}

            {!checkinsSupported && (
              <Text style={[styles.note, isRTL && styles.rtl]}>
                {language === 'ckb'
                  ? 'پرسینەوە لەم وێبگەڕەدا پشتگیری ناکرێت.'
                  : 'Notifications are not supported in this browser.'}
              </Text>
            )}

            <Text style={[styles.sectionTitle, isRTL && styles.rtl]}>{s.planAndUsage[language]}</Text>
            <TouchableOpacity style={[styles.row, isRTL && styles.rowRtl]} onPress={() => setScreen('paywall')}>
              <View>
                <Text style={styles.rowLabel}>
                  {subscription?.tier === 'free' || !subscription ? 'Free' : 'Premium'}
                </Text>
                {quota && (
                  <Text style={styles.note}>
                    {s.dailyMessagesUsed[language]
                      .replace('{used}', String(quota.usedToday))
                      .replace('{limit}', String(quota.dailyLimit))}
                  </Text>
                )}
              </View>
              <Text style={styles.rowValue}>{s.selectPlan[language]}</Text>
            </TouchableOpacity>

            <Text style={[styles.sectionTitle, isRTL && styles.rtl]}>{s.accountSectionTitle[language]}</Text>
            <View style={styles.card}>
              {user?.email ? (
                <>
                  <Text style={[styles.rowLabel, isRTL && styles.rtlText]}>
                    {s.signedInAs[language].replace('{email}', user.email)}
                  </Text>
                  <TouchableOpacity style={styles.dangerBtn} onPress={() => void signOut()}>
                    <Text style={styles.dangerBtnText}>{s.signOut[language]}</Text>
                  </TouchableOpacity>
                </>
              ) : (
                <>
                  <Text style={[styles.note, isRTL && styles.rtlText]}>
                    {s.optionalAccountHint[language]}
                  </Text>
                  <TextInput
                    value={claimEmail}
                    onChangeText={setClaimEmail}
                    placeholder={s.emailPlaceholder[language]}
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    style={styles.input}
                  />
                  <TextInput
                    value={claimPassword}
                    onChangeText={setClaimPassword}
                    placeholder={s.passwordPlaceholder[language]}
                    placeholderTextColor={colors.textMuted}
                    secureTextEntry
                    autoCapitalize="none"
                    style={styles.input}
                  />
                  {claimError && <Text style={styles.errorText}>{claimError}</Text>}
                  {claimStatus && <Text style={styles.successText}>{claimStatus}</Text>}
                  <TouchableOpacity
                    style={[
                      styles.secondaryBtn,
                      (!claimEmail.includes('@') || claimPassword.length < 8 || claiming) && styles.disabled,
                    ]}
                    disabled={!claimEmail.includes('@') || claimPassword.length < 8 || claiming}
                    onPress={() => void handleClaim()}
                  >
                    <Text style={styles.secondaryBtnText}>{s.claimAccountButton[language]}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.dangerBtn} onPress={() => void signOut()}>
                    <Text style={styles.dangerBtnText}>{s.signOut[language]}</Text>
                  </TouchableOpacity>
                </>
              )}
            </View>

            <PWAInstallButton language={language} />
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
    minHeight: 54,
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
    minHeight: 48,
  },
  rowLabel: { fontSize: 14, fontWeight: '700', color: colors.text },
  rowValue: { fontSize: 15, fontWeight: '800', color: COMPANION.world.themeColor },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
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
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
  },
  input: {
    minHeight: 44,
    backgroundColor: colors.bg,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    fontSize: 15,
    color: colors.text,
  },
  secondaryBtn: {
    minHeight: 44,
    backgroundColor: colors.surfaceSoft,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  secondaryBtnText: { fontSize: 14, fontWeight: '700', color: colors.text },
  dangerBtn: {
    minHeight: 44,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  dangerBtnText: { fontSize: 14, fontWeight: '700', color: colors.danger },
  disabled: { opacity: 0.45 },
  errorText: { fontSize: 13, color: colors.danger, fontWeight: '600' },
  successText: { fontSize: 13, color: colors.primary, fontWeight: '700' },
  note: { fontSize: 12, color: colors.textMuted, fontVariant: ['tabular-nums'] },
  cta: {
    minHeight: 50,
    backgroundColor: COMPANION.world.themeColor,
    borderRadius: radii.pill,
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.md,
  },
  ctaText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
