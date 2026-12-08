import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { COMPANION_STRINGS } from '@kac/shared';
import { TopBar } from '../components/TopBar';
import { useApp } from '../context/AppContext';
import { colors, radii, spacing } from '../theme/tokens';

type AuthMode = 'register' | 'signin';

export function AuthConsentScreen() {
  const { language, isRTL, strings, registerUser, loginUser } = useApp();
  const s = COMPANION_STRINGS;
  const [mode, setMode] = useState<AuthMode>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isAdult, setIsAdult] = useState(false);
  const [aiAccepted, setAiAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const trimmedEmail = email.trim();
  const validOptionalCredentials =
    (!trimmedEmail && !password) ||
    (trimmedEmail.includes('@') && password.length >= 8);

  const canRegister =
    name.trim().length > 0 && isAdult && aiAccepted && validOptionalCredentials && !submitting;
  const canSignIn = trimmedEmail.includes('@') && password.length >= 8 && !submitting;
  const canContinue = mode === 'register' ? canRegister : canSignIn;

  const handleSubmit = async () => {
    if (!canContinue) return;
    setError(null);
    setSubmitting(true);
    if (mode === 'register') {
      const err = await registerUser(
        name.trim(),
        trimmedEmail || undefined,
        password || undefined,
      );
      if (err) setError(err);
    } else {
      const err = await loginUser(trimmedEmail, password);
      if (err) setError(err);
    }
    setSubmitting(false);
  };

  return (
    <View style={styles.container}>
      <TopBar />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={[styles.title, isRTL && styles.rtlText]}>{strings.authTitle}</Text>
        <Text style={[styles.subtitle, isRTL && styles.rtlText]}>{strings.authSubtitle}</Text>

        <View style={[styles.tabs, isRTL && styles.rowRtl]}>
          <TouchableOpacity
            style={[styles.tab, mode === 'register' && styles.tabActive]}
            onPress={() => {
              setMode('register');
              setError(null);
            }}
          >
            <Text style={[styles.tabText, mode === 'register' && styles.tabTextActive]}>
              {s.newAccountTab[language]}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, mode === 'signin' && styles.tabActive]}
            onPress={() => {
              setMode('signin');
              setError(null);
            }}
          >
            <Text style={[styles.tabText, mode === 'signin' && styles.tabTextActive]}>
              {s.signInTab[language]}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          {mode === 'register' && (
            <>
              <Text style={[styles.label, isRTL && styles.rtlText]}>
                {strings.displayNameLabel}
              </Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder={strings.displayNamePlaceholder}
                placeholderTextColor={colors.textMuted}
                style={[styles.input, isRTL && styles.rtlInput]}
              />
            </>
          )}

          <View style={styles.credBlock}>
            <Text style={[styles.label, isRTL && styles.rtlText]}>{s.emailLabel[language]}</Text>
            {mode === 'register' && (
              <Text style={[styles.hintText, isRTL && styles.rtlText]}>
                {s.optionalAccountHint[language]}
              </Text>
            )}
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder={s.emailPlaceholder[language]}
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              keyboardType="email-address"
              style={styles.input}
            />

            <Text style={[styles.label, isRTL && styles.rtlText]}>
              {s.passwordLabel[language]}
            </Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder={s.passwordPlaceholder[language]}
              placeholderTextColor={colors.textMuted}
              secureTextEntry
              autoCapitalize="none"
              style={styles.input}
              onSubmitEditing={() => void handleSubmit()}
            />
          </View>

          {mode === 'register' && (
            <>
              <View style={[styles.switchRow, isRTL && styles.rowRtl]}>
                <Text style={[styles.switchLabel, isRTL && styles.rtlText]}>
                  {strings.ageConfirmLabel}
                </Text>
                <Switch
                  value={isAdult}
                  onValueChange={setIsAdult}
                  trackColor={{ true: colors.secondary }}
                />
              </View>

              <View style={[styles.switchRow, isRTL && styles.rowRtl]}>
                <Text style={[styles.switchLabel, isRTL && styles.rtlText]}>
                  {strings.aiConsentLabel}
                </Text>
                <Switch
                  value={aiAccepted}
                  onValueChange={setAiAccepted}
                  trackColor={{ true: colors.secondary }}
                />
              </View>
            </>
          )}
        </View>

        {error && (
          <View style={styles.errorBox}>
            <Text style={[styles.errorText, isRTL && styles.rtlText]}>{error}</Text>
          </View>
        )}

        <TouchableOpacity
          style={[styles.cta, !canContinue && styles.ctaDisabled]}
          disabled={!canContinue}
          onPress={() => void handleSubmit()}
        >
          <Text style={styles.ctaText}>
            {mode === 'register' ? strings.continueButton : s.signInButton[language]}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.md },
  title: { fontSize: 28, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: 15, color: colors.textMuted, lineHeight: 22 },
  rtlText: { textAlign: 'right', writingDirection: 'rtl' },
  tabs: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceSoft,
    borderRadius: radii.md,
    padding: 4,
    gap: 4,
  },
  tab: {
    flex: 1,
    minHeight: 44,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabActive: { backgroundColor: colors.surface },
  tabText: { fontSize: 14, fontWeight: '700', color: colors.textMuted },
  tabTextActive: { color: colors.primary },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  credBlock: { gap: spacing.xs },
  label: { fontSize: 14, fontWeight: '700', color: colors.text, marginTop: 2 },
  hintText: { fontSize: 12, color: colors.textMuted, lineHeight: 17 },
  input: {
    minHeight: 46,
    backgroundColor: colors.bg,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 16,
    color: colors.text,
  },
  rtlInput: { textAlign: 'right', writingDirection: 'rtl' },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    minHeight: 44,
  },
  rowRtl: { flexDirection: 'row-reverse' },
  switchLabel: { flex: 1, fontSize: 13, color: colors.text, lineHeight: 19 },
  errorBox: {
    backgroundColor: '#FEE2E2',
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: '#FCA5A5',
    padding: spacing.sm,
  },
  errorText: { color: colors.danger, fontSize: 13, fontWeight: '600' },
  cta: {
    minHeight: 50,
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingVertical: spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaDisabled: { opacity: 0.45 },
  ctaText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
