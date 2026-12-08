import React, { useState } from 'react';
import { Modal, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COMPANION_STRINGS, SupportedLanguage } from '@kac/shared';
import { useOnlineStatus, usePWAInstall } from '../services/pwa';
import { colors, radii, spacing } from '../theme/tokens';

export function OfflineIndicator({ language }: { language: SupportedLanguage }) {
  const online = useOnlineStatus();
  if (online || Platform.OS !== 'web') return null;

  return (
    <View style={styles.offlineBar}>
      <Text style={[styles.offlineText, language === 'ckb' && styles.rtlText]}>
        {COMPANION_STRINGS.offlineBanner[language]}
      </Text>
    </View>
  );
}

export function PWAInstallButton({
  language,
  compact = false,
}: {
  language: SupportedLanguage;
  compact?: boolean;
}) {
  const { canInstall, hasNativePrompt, isIOS, promptInstall } = usePWAInstall();
  const [showIOSModal, setShowIOSModal] = useState(false);
  const s = COMPANION_STRINGS;
  const isRTL = language === 'ckb';

  if (!canInstall) return null;

  const handlePress = () => {
    if (hasNativePrompt) {
      void promptInstall();
    } else if (isIOS) {
      setShowIOSModal(true);
    }
  };

  return (
    <>
      <TouchableOpacity
        style={[compact ? styles.compactBtn : styles.fullBtn]}
        onPress={handlePress}
        accessibilityRole="button"
      >
        <Text style={compact ? styles.compactText : styles.fullText}>
          {isIOS && !hasNativePrompt ? s.installOnIOS[language] : s.installApp[language]}
        </Text>
      </TouchableOpacity>

      <Modal
        visible={showIOSModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowIOSModal(false)}
      >
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={[styles.modalTitle, isRTL && styles.rtlText]}>
              {s.iosInstallTitle[language]}
            </Text>
            <Text style={[styles.modalBody, isRTL && styles.rtlText]}>
              {s.iosInstallSteps[language]}
            </Text>
            <TouchableOpacity style={styles.closeBtn} onPress={() => setShowIOSModal(false)}>
              <Text style={styles.closeBtnText}>{s.continue[language]}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  offlineBar: {
    backgroundColor: '#5B4636',
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    alignItems: 'center',
  },
  offlineText: { color: '#FFF7E6', fontSize: 12, fontWeight: '700', textAlign: 'center' },
  rtlText: { textAlign: 'right', writingDirection: 'rtl' },
  compactBtn: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: radii.sm,
    backgroundColor: 'rgba(43, 102, 85, 0.12)',
  },
  compactText: { fontSize: 12, fontWeight: '700', color: colors.primary },
  fullBtn: {
    minHeight: 46,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#E5F1EB',
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  fullText: { fontSize: 14, fontWeight: '700', color: colors.primary },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 28, 23, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: colors.text },
  modalBody: { fontSize: 14, color: colors.textMuted, lineHeight: 22 },
  closeBtn: {
    minHeight: 44,
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
});
