import React, { useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  COMPANION_STRINGS,
  PlanCategory,
  PlanItem,
  SupportedLanguage,
} from '@kac/shared';
import { colors, radii, spacing } from '../theme/tokens';

interface Props {
  visible: boolean;
  onClose: () => void;
  language: SupportedLanguage;
  companionName: string;
  items: PlanItem[];
  onAdd: (category: PlanCategory, title: string) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onDiscuss: (item: PlanItem) => void;
}

const CATEGORIES: PlanCategory[] = ['goal', 'plan', 'list'];

export function PlansModal({
  visible,
  onClose,
  language,
  companionName,
  items,
  onAdd,
  onToggle,
  onDelete,
  onDiscuss,
}: Props) {
  const [activeTab, setActiveTab] = useState<PlanCategory>('goal');
  const [draft, setDraft] = useState('');

  const s = COMPANION_STRINGS;
  const isRTL = language === 'ckb';

  const tabLabel = (cat: PlanCategory) =>
    cat === 'goal' ? s.tabGoals[language] : cat === 'plan' ? s.tabPlans[language] : s.tabLists[language];

  const filtered = items.filter((item) => item.category === activeTab);

  const handleSubmit = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    onAdd(activeTab, trimmed);
    setDraft('');
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={[styles.headerRow, isRTL && styles.rowRtl]}>
            <Text style={[styles.eyebrow, isRTL && styles.rtlText]}>{s.tabsTitle[language]}</Text>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              accessibilityLabel="Close"
            >
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.tabsRow, isRTL && styles.rowRtl]}>
            {CATEGORIES.map((cat) => {
              const count = items.filter((i) => i.category === cat && !i.done).length;
              const isActive = activeTab === cat;
              return (
                <TouchableOpacity
                  key={cat}
                  style={[styles.tabBtn, isActive && styles.tabBtnActive]}
                  onPress={() => setActiveTab(cat)}
                >
                  <Text
                    style={[styles.tabText, isActive && styles.tabTextActive]}
                    numberOfLines={1}
                  >
                    {tabLabel(cat)}
                    {count > 0 ? ` (${count})` : ''}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={[styles.addRow, isRTL && styles.rowRtl]}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              placeholder={s.addPlanPlaceholder[language]}
              placeholderTextColor={colors.textMuted}
              style={[styles.input, isRTL && styles.rtlInput]}
              onSubmitEditing={handleSubmit}
              returnKeyType="done"
            />
            <TouchableOpacity
              style={[styles.addBtn, !draft.trim() && styles.addBtnDisabled]}
              onPress={handleSubmit}
              disabled={!draft.trim()}
            >
              <Text style={styles.addBtnText} numberOfLines={1}>
                {s.addPlanButton[language]}
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.listScroll}
            contentContainerStyle={styles.listContent}
            keyboardShouldPersistTaps="handled"
          >
            {filtered.length === 0 ? (
              <Text style={[styles.emptyText, isRTL && styles.rtlText]}>
                {s.plansEmpty[language]}
              </Text>
            ) : (
              filtered.map((item) => (
                <View
                  key={item.id}
                  style={[styles.itemRow, item.done && styles.itemRowDone, isRTL && styles.rowRtl]}
                >
                  <TouchableOpacity
                    style={[styles.itemMain, isRTL && styles.rowRtl]}
                    onPress={() => onToggle(item.id)}
                  >
                    <View style={[styles.checkbox, item.done && styles.checkboxDone]}>
                      <Text style={styles.checkboxText}>{item.done ? '✓' : ''}</Text>
                    </View>
                    <Text
                      style={[
                        styles.itemTitle,
                        item.done && styles.itemTitleDone,
                        isRTL && styles.rtlText,
                      ]}
                    >
                      {item.title}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.iconActionBtn}
                    onPress={() => onDiscuss(item)}
                    accessibilityLabel={s.discussWithCompanion[language].replace(
                      '{name}',
                      companionName,
                    )}
                  >
                    <Text style={styles.iconActionText}>💬</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.iconActionBtn}
                    onPress={() => onDelete(item.id)}
                    accessibilityLabel="Delete"
                  >
                    <Text style={styles.deleteText}>✕</Text>
                  </TouchableOpacity>
                </View>
              ))
            )}
          </ScrollView>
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
    maxWidth: 460,
    maxHeight: '86%',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    gap: spacing.sm + 2,
  },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowRtl: { flexDirection: 'row-reverse' },
  eyebrow: { fontSize: 15, fontWeight: '800', color: colors.secondary },
  closeBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: { fontSize: 17, fontWeight: '700', color: colors.textMuted },
  tabsRow: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceSoft,
    borderRadius: radii.md,
    padding: 4,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  tabBtnActive: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
    fontVariant: ['tabular-nums'],
  },
  tabTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  addRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: {
    flex: 1,
    minHeight: 44,
    backgroundColor: colors.bg,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    fontSize: 14,
    color: colors.text,
  },
  rtlInput: { textAlign: 'right', writingDirection: 'rtl' },
  rtlText: { textAlign: 'right', writingDirection: 'rtl' },
  addBtn: {
    minHeight: 44,
    paddingHorizontal: 16,
    borderRadius: radii.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnDisabled: { opacity: 0.45 },
  addBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  listScroll: { maxHeight: 340 },
  listContent: { gap: 8, paddingBottom: 4 },
  emptyText: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center',
    paddingVertical: spacing.lg,
    lineHeight: 20,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.bg,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 4,
    gap: 4,
  },
  itemRowDone: {
    backgroundColor: '#EDF6F0',
    borderColor: '#A9CEB8',
  },
  itemMain: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 4,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxDone: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  checkboxText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  itemTitle: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.text, lineHeight: 20 },
  itemTitleDone: { color: colors.textMuted, textDecorationLine: 'line-through' },
  iconActionBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconActionText: { fontSize: 16 },
  deleteText: { fontSize: 14, fontWeight: '700', color: colors.textMuted },
});
