import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { colors, radii, spacing } from '../theme/tokens';

interface TopBarProps {
  title?: string;
  onBack?: () => void;
}

export function TopBar({ title, onBack }: TopBarProps) {
  const { isRTL, strings, toggleLanguage } = useApp();

  return (
    <View style={[styles.row, isRTL && styles.rowRtl]}>
      {onBack ? (
        <TouchableOpacity style={styles.pill} onPress={onBack}>
          <Text style={styles.pillText}>{strings.back}</Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{strings.aiDisclosureBadge}</Text>
        </View>
      )}

      {title ? (
        <Text style={[styles.title, isRTL && styles.rtlText]} numberOfLines={1}>
          {title}
        </Text>
      ) : (
        <View />
      )}

      <TouchableOpacity style={styles.langBtn} onPress={toggleLanguage}>
        <Text style={styles.langBtnText}>{strings.switchLanguage}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  rowRtl: {
    flexDirection: 'row-reverse',
  },
  badge: {
    backgroundColor: colors.surfaceSoft,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.secondary,
  },
  pill: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pillText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
  },
  title: {
    flex: 1,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  rtlText: {
    writingDirection: 'rtl',
  },
  langBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  langBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});
