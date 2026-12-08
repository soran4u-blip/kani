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
import { TopBar } from '../components/TopBar';
import { useApp } from '../context/AppContext';
import { colors, radii, spacing } from '../theme/tokens';

export function AuthConsentScreen() {
  const { isRTL, strings, registerUser } = useApp();
  const [name, setName] = useState('');
  const [isAdult, setIsAdult] = useState(true);
  const [aiAccepted, setAiAccepted] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const canContinue = name.trim().length > 0 && isAdult && aiAccepted && !submitting;

  const handleStart = async () => {
    if (!canContinue) return;
    setSubmitting(true);
    await registerUser(name.trim());
    setSubmitting(false);
  };

  return (
    <View style={styles.container}>
      <TopBar />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.title, isRTL && styles.rtlText]}>{strings.authTitle}</Text>
        <Text style={[styles.subtitle, isRTL && styles.rtlText]}>{strings.authSubtitle}</Text>

        <View style={styles.card}>
          <Text style={[styles.label, isRTL && styles.rtlText]}>{strings.displayNameLabel}</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder={strings.displayNamePlaceholder}
            placeholderTextColor={colors.textMuted}
            style={[styles.input, isRTL && styles.rtlInput]}
          />

          <View style={[styles.switchRow, isRTL && styles.rowRtl]}>
            <Text style={[styles.switchLabel, isRTL && styles.rtlText]}>
              {strings.ageConfirmLabel}
            </Text>
            <Switch value={isAdult} onValueChange={setIsAdult} trackColor={{ true: colors.secondary }} />
          </View>

          <View style={[styles.switchRow, isRTL && styles.rowRtl]}>
            <Text style={[styles.switchLabel, isRTL && styles.rtlText]}>
              {strings.aiConsentLabel}
            </Text>
            <Switch value={aiAccepted} onValueChange={setAiAccepted} trackColor={{ true: colors.secondary }} />
          </View>
        </View>

        <TouchableOpacity
          style={[styles.cta, !canContinue && styles.ctaDisabled]}
          disabled={!canContinue}
          onPress={handleStart}
        >
          <Text style={styles.ctaText}>{strings.continueButton}</Text>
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
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.md,
  },
  label: { fontSize: 14, fontWeight: '700', color: colors.text },
  input: {
    backgroundColor: colors.bg,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    fontSize: 16,
    color: colors.text,
  },
  rtlInput: { textAlign: 'right', writingDirection: 'rtl' },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  rowRtl: { flexDirection: 'row-reverse' },
  switchLabel: { flex: 1, fontSize: 13, color: colors.text, lineHeight: 19 },
  cta: {
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  ctaDisabled: { opacity: 0.45 },
  ctaText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
