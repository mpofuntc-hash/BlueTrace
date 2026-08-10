import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { CaptureModule } from '@bluetrace/shared';
import { enqueueRecord, getCachedSites, getSession } from '../lib/storage';
import { colors } from '../styles';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../App';

type Props = NativeStackScreenProps<RootStackParamList, 'Hygiene'>;

interface ChecklistItem {
  item: string;
  passed: boolean | null;
  notes: string;
}

const defaultChecklist = [
  'Surfaces cleaned and sanitized',
  'Floors swept and mopped',
  'Waste bins emptied',
  'Equipment cleaned',
  'Walls and doors wiped',
  'Drains checked and cleaned',
];

export default function HygieneScreen({ route, navigation }: Props) {
  const [checklist, setChecklist] = useState<ChecklistItem[]>(
    defaultChecklist.map(item => ({ item, passed: null, notes: '' }))
  );
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  function updateItem(idx: number, field: keyof ChecklistItem, value: any) {
    const updated = [...checklist];
    updated[idx] = { ...updated[idx], [field]: value };
    setChecklist(updated);
  }

  const completedCount = checklist.filter(i => i.passed !== null).length;
  const passedCount = checklist.filter(i => i.passed === true).length;
  const score = completedCount > 0 ? Math.round((passedCount / completedCount) * 100) : 0;
  const overallPassed = completedCount === checklist.length && passedCount >= checklist.length * 0.8;

  async function handleSave() {
    setSaving(true);
    const session = await getSession();
    const sites = await getCachedSites();

    await enqueueRecord(CaptureModule.HYGIENE, {
      siteId: sites[0]?.id || 'unknown',
      userId: session?.userId,
      areaId: route.params?.areaId || null,
      checkDate: new Date().toISOString(),
      checklist,
      overallPassed,
      scorePercent: score,
      notes: notes || null,
    });

    setSaving(false);
    setSaved(true);
    setTimeout(() => navigation.goBack(), 1500);
  }

  if (saved) {
    return (
      <View style={styles.center}>
        <Text style={styles.icon}>✅</Text>
        <Text style={styles.savedText}>Hygiene check saved to offline queue</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Text style={styles.subtitle}>Complete the hygiene checklist for this area</Text>

      {checklist.map((item, idx) => (
        <View key={idx} style={styles.checkCard}>
          <Text style={styles.checkLabel}>{item.item}</Text>
          <View style={styles.checkRow}>
            <TouchableOpacity
              style={[styles.checkBtn, item.passed === true && styles.checkPass]}
              onPress={() => updateItem(idx, 'passed', true)}
            >
              <Text style={[styles.checkBtnText, item.passed === true && styles.checkBtnTextActive]}>✓ Pass</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.checkBtn, item.passed === false && styles.checkFail]}
              onPress={() => updateItem(idx, 'passed', false)}
            >
              <Text style={[styles.checkBtnText, item.passed === false && styles.checkBtnTextActive]}>✗ Fail</Text>
            </TouchableOpacity>
          </View>
          {item.passed === false && (
            <TextInput
              style={styles.checkNotes}
              value={item.notes}
              onChangeText={v => updateItem(idx, 'notes', v)}
              placeholder="Reason for failure..."
              placeholderTextColor="#94a3b8"
            />
          )}
        </View>
      ))}

      {/* Score */}
      {completedCount > 0 && (
        <View style={[styles.scoreBox, { backgroundColor: overallPassed ? colors.greenLight : colors.redLight }]}>
          <Text style={[styles.scoreText, { color: overallPassed ? colors.green : colors.red }]}>
            Score: {score}% ({passedCount}/{completedCount} passed)
          </Text>
        </View>
      )}

      <Text style={styles.label}>Additional Notes</Text>
      <TextInput style={styles.textArea} value={notes} onChangeText={setNotes} placeholder="Optional notes..." placeholderTextColor="#94a3b8" multiline />

      <TouchableOpacity style={styles.button} onPress={handleSave} disabled={saving || completedCount < checklist.length}>
        <Text style={styles.buttonText}>
          {saving ? 'Saving...' : completedCount < checklist.length ? `Complete checklist (${completedCount}/${checklist.length})` : 'Save Hygiene Check'}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.slate50 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  icon: { fontSize: 48 },
  savedText: { fontSize: 16, fontWeight: '600', color: colors.green, marginTop: 12 },
  subtitle: { fontSize: 14, color: colors.slate500, marginBottom: 16 },
  checkCard: { backgroundColor: colors.white, borderRadius: 12, padding: 12, marginBottom: 8, borderWidth: 1, borderColor: colors.slate200 },
  checkLabel: { fontSize: 14, fontWeight: '500', color: colors.slate900, marginBottom: 8 },
  checkRow: { flexDirection: 'row', gap: 8 },
  checkBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: colors.slate300, alignItems: 'center', backgroundColor: colors.white },
  checkPass: { backgroundColor: colors.green, borderColor: colors.green },
  checkFail: { backgroundColor: colors.red, borderColor: colors.red },
  checkBtnText: { fontSize: 14, fontWeight: '600', color: colors.slate700 },
  checkBtnTextActive: { color: colors.white },
  checkNotes: { borderWidth: 1, borderColor: colors.slate300, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 6, fontSize: 13, marginTop: 8, backgroundColor: colors.white },
  scoreBox: { borderRadius: 8, padding: 12, marginBottom: 12 },
  scoreText: { fontSize: 16, fontWeight: '700', textAlign: 'center' },
  label: { fontSize: 14, fontWeight: '500', color: colors.slate700, marginBottom: 6, marginTop: 12 },
  textArea: { borderWidth: 1, borderColor: colors.slate300, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, backgroundColor: colors.white, minHeight: 60, textAlignVertical: 'top', marginBottom: 8 },
  button: { backgroundColor: colors.primary, borderRadius: 8, paddingVertical: 14, alignItems: 'center', marginTop: 8 },
  buttonText: { color: colors.white, fontSize: 16, fontWeight: '600' },
});
