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

export function MemoryNotebookScreen() {
  const {
    language,
    isRTL,
    strings,
    user,
    memories,
    addMemory,
    updateMemory,
    deleteMemory,
    toggleMemoryPause,
    setScreen,
  } = useApp();

  const [newNote, setNewNote] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');

  const handleAdd = async () => {
    if (!newNote.trim()) return;
    await addMemory(newNote.trim());
    setNewNote('');
  };

  const startEdit = (id: string, current: string) => {
    setEditingId(id);
    setEditDraft(current);
  };

  const saveEdit = async () => {
    if (!editingId || !editDraft.trim()) return;
    await updateMemory(editingId, editDraft.trim());
    setEditingId(null);
    setEditDraft('');
  };

  return (
    <View style={styles.container}>
      <TopBar title={strings.notebookTitle} onBack={() => setScreen('world')} />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.subtitle, isRTL && styles.rtlText]}>
          {strings.notebookSubtitle}
        </Text>

        <View style={[styles.pauseCard, isRTL && styles.rowRtl]}>
          <Text style={[styles.pauseLabel, isRTL && styles.rtlText]}>
            {strings.notebookPauseLabel}
          </Text>
          <Switch
            value={Boolean(user?.memoryPaused)}
            onValueChange={toggleMemoryPause}
            trackColor={{ true: colors.primary }}
          />
        </View>

        <View style={[styles.addRow, isRTL && styles.rowRtl]}>
          <TextInput
            value={newNote}
            onChangeText={setNewNote}
            placeholder={strings.notebookAddPlaceholder}
            placeholderTextColor={colors.textMuted}
            style={[styles.input, isRTL && styles.rtlInput]}
          />
          <TouchableOpacity style={styles.addBtn} onPress={handleAdd}>
            <Text style={styles.addBtnText}>{strings.notebookAddButton}</Text>
          </TouchableOpacity>
        </View>

        {memories.length === 0 ? (
          <Text style={[styles.empty, isRTL && styles.rtlText]}>{strings.notebookEmpty}</Text>
        ) : (
          memories.map((mem) => {
            const isEditing = editingId === mem.id;
            return (
              <View key={mem.id} style={styles.memCard}>
                {isEditing ? (
                  <View style={[styles.editRow, isRTL && styles.rowRtl]}>
                    <TextInput
                      value={editDraft}
                      onChangeText={setEditDraft}
                      style={[styles.input, isRTL && styles.rtlInput]}
                    />
                    <TouchableOpacity style={styles.saveBtn} onPress={saveEdit}>
                      <Text style={styles.saveText}>
                        {language === 'ckb' ? 'پاشەکەوت' : 'Save'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={[styles.memRow, isRTL && styles.rowRtl]}>
                    <Text style={[styles.memText, isRTL && styles.rtlText]}>{mem.content}</Text>
                    <View style={[styles.actions, isRTL && styles.rowRtl]}>
                      <TouchableOpacity onPress={() => startEdit(mem.id, mem.content)}>
                        <Text style={styles.editLink}>
                          {language === 'ckb' ? 'دەستکاری' : 'Edit'}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => deleteMemory(mem.id)}>
                        <Text style={styles.deleteText}>{strings.notebookDelete}</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.md, gap: spacing.md },
  subtitle: { fontSize: 14, color: colors.textMuted, lineHeight: 20 },
  rtlText: { textAlign: 'right', writingDirection: 'rtl' },
  pauseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowRtl: { flexDirection: 'row-reverse' },
  pauseLabel: { fontSize: 14, fontWeight: '700', color: colors.text },
  addRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
  input: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.text,
  },
  rtlInput: { textAlign: 'right', writingDirection: 'rtl' },
  addBtn: {
    backgroundColor: colors.secondary,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 11,
  },
  addBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  empty: { fontSize: 14, color: colors.textMuted, textAlign: 'center', marginTop: spacing.lg },
  memCard: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  memRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  editRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  memText: { flex: 1, fontSize: 14, color: colors.text },
  actions: { flexDirection: 'row', gap: spacing.sm },
  editLink: { fontSize: 13, fontWeight: '700', color: colors.secondary },
  deleteText: { fontSize: 13, fontWeight: '700', color: colors.danger },
  saveBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
  },
  saveText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
});
