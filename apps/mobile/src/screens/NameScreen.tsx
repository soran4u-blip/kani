import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import {
  COMPANION,
  COMPANION_STRINGS,
  MAX_COMPANION_NAME_LENGTH,
  normalizeCompanionName,
} from '@kac/shared';
import { SpiritView } from '../components/valley/SpiritView';
import { TopBar } from '../components/TopBar';
import { useApp } from '../context/AppContext';
import { colors, radii, spacing } from '../theme/tokens';

/** Onboarding: keep the companion's name or give it a new one. */
export function NameScreen() {
  const { language, isRTL, user, accessory, spiritColor, saveCompanionSettings, setScreen } = useApp();
  const [draft, setDraft] = useState(user?.companionName ?? '');
  const [saving, setSaving] = useState(false);
  const defaultName = COMPANION.name[language];
  const chosen = normalizeCompanionName(draft);
  const s = COMPANION_STRINGS;

  const next = async (name: string | null) => {
    if (saving) return;
    setSaving(true);
    await saveCompanionSettings({ companionName: name });
    setSaving(false);
    setScreen('voice');
  };

  return (
    <View style={styles.container}>
      <TopBar onBack={() => setScreen(user?.onboardingCompleted ? 'voice' : 'match')} />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <SpiritView size="lg" mood={chosen ? 'celebrate' : 'idle'} accessory={accessory} spiritColor={spiritColor} />
        </View>
        <Text style={[styles.title, isRTL && styles.rtl]}>{s.nameTitle[language]}</Text>
        <Text style={[styles.subtitle, isRTL && styles.rtl]}>
          {s.nameSubtitle[language].replace('{name}', defaultName)}
        </Text>

        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder={s.namePlaceholder[language]}
          placeholderTextColor={colors.textMuted}
          maxLength={MAX_COMPANION_NAME_LENGTH}
          style={[styles.input, isRTL && styles.rtlInput]}
          onSubmitEditing={() => chosen && next(chosen)}
          returnKeyType="done"
        />

        <TouchableOpacity
          style={[styles.cta, (!chosen || saving) && styles.disabled]}
          disabled={!chosen || saving}
          onPress={() => chosen && next(chosen)}
        >
          <Text style={styles.ctaText}>{s.useName[language]}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.skip} disabled={saving} onPress={() => next(null)}>
          <Text style={styles.skipText}>{s.keepName[language].replace('{name}', defaultName)}</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.md },
  hero: { alignItems: 'center', marginBottom: spacing.sm },
  title: { fontSize: 24, fontWeight: '800', color: colors.text, textAlign: 'center' },
  subtitle: { fontSize: 15, color: colors.textMuted, textAlign: 'center', lineHeight: 22 },
  rtl: { writingDirection: 'rtl' },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    fontSize: 18,
    color: colors.text,
    textAlign: 'center',
  },
  rtlInput: { writingDirection: 'rtl' },
  cta: {
    backgroundColor: COMPANION.world.themeColor,
    borderRadius: radii.pill,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  disabled: { opacity: 0.5 },
  ctaText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  skip: { alignItems: 'center', paddingVertical: spacing.sm },
  skipText: { color: colors.textMuted, fontSize: 15, fontWeight: '600' },
});
