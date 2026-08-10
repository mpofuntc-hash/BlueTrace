import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { CaptureModule } from '@bluetrace/shared';
import { enqueueRecord, getCachedSites, getSession } from '../lib/storage';
import { colors } from '../styles';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../App';

type Props = NativeStackScreenProps<RootStackParamList, 'CCV'>;

export default function CCVScreen({ navigation }: Props) {
  const [area, setArea] = useState('');
  const [chemical, setChemical] = useState('');
  const [method, setMethod] = useState('Satellite Dilution');
  const [expectedPpm, setExpectedPpm] = useState('');
  const [actualPpm, setActualPpm] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const expected = parseFloat(expectedPpm) || 0;
  const actual = parseFloat(actualPpm) || 0;
  const tolerance = expected * 0.15; // 15% tolerance
  const passed = expected > 0 ? Math.abs(actual - expected) <= tolerance : null;

  async function handleSave() {
    if (!area || !chemical) return;
    setSaving(true);
    const session = await getSession();
    const sites = await getCachedSites();

    await enqueueRecord(CaptureModule.CCV, {
      siteId: sites[0]?.id || 'unknown',
      userId: session?.userId,
      checkDate: new Date().toISOString(),
      area,
      chemical,
      method,
      expectedPpm: expected || null,
      actualPpm: actual || null,
      passed,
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
        <Text style={styles.savedText}>CCV record saved to offline queue</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      <Text style={styles.label}>Area *</Text>
      <TextInput style={styles.input} value={area} onChangeText={setArea} placeholder="e.g. Mixing Room" placeholderTextColor="#94a3b8" />

      <Text style={styles.label}>Chemical *</Text>
      <TextInput style={styles.input} value={chemical} onChangeText={setChemical} placeholder="e.g. QAC Sanitizer" placeholderTextColor="#94a3b8" />

      <Text style={styles.label}>Dilution Method</Text>
      <View style={styles.pickerRow}>
        {['Satellite Dilution', 'Manual Dilution', 'Ready-to-Use'].map(m => (
          <TouchableOpacity key={m} style={[styles.pickerBtn, method === m && styles.pickerActive]} onPress={() => setMethod(m)}>
            <Text style={[styles.pickerText, method === m && styles.pickerTextActive]}>{m}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>Expected PPM</Text>
          <TextInput style={styles.input} value={expectedPpm} onChangeText={setExpectedPpm} keyboardType="numeric" placeholder="200" placeholderTextColor="#94a3b8" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>Actual PPM</Text>
          <TextInput style={styles.input} value={actualPpm} onChangeText={setActualPpm} keyboardType="numeric" placeholder="195" placeholderTextColor="#94a3b8" />
        </View>
      </View>

      {passed !== null && (
        <View style={[styles.resultBox, { backgroundColor: passed ? colors.greenLight : colors.redLight }]}>
          <Text style={[styles.resultText, { color: passed ? colors.green : colors.red }]}>
            {passed ? '✓ PASS — within tolerance (±15%)' : '✗ FAIL — outside tolerance'}
          </Text>
        </View>
      )}

      <Text style={styles.label}>Notes</Text>
      <TextInput style={styles.textArea} value={notes} onChangeText={setNotes} placeholder="Optional notes..." placeholderTextColor="#94a3b8" multiline />

      <TouchableOpacity style={styles.button} onPress={handleSave} disabled={saving || !area || !chemical}>
        <Text style={styles.buttonText}>{saving ? 'Saving...' : 'Save CCV Record'}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.slate50 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  icon: { fontSize: 48 },
  savedText: { fontSize: 16, fontWeight: '600', color: colors.green, marginTop: 12 },
  label: { fontSize: 14, fontWeight: '500', color: colors.slate700, marginBottom: 6, marginTop: 12 },
  input: { borderWidth: 1, borderColor: colors.slate300, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, backgroundColor: colors.white, marginBottom: 8 },
  textArea: { borderWidth: 1, borderColor: colors.slate300, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, backgroundColor: colors.white, minHeight: 60, textAlignVertical: 'top', marginBottom: 8 },
  row: { flexDirection: 'row', gap: 12 },
  pickerRow: { flexDirection: 'row', gap: 6, marginBottom: 8 },
  pickerBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: colors.slate300, alignItems: 'center', backgroundColor: colors.white },
  pickerActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  pickerText: { fontSize: 11, fontWeight: '600', color: colors.slate700 },
  pickerTextActive: { color: colors.white },
  resultBox: { borderRadius: 8, padding: 12, marginBottom: 8 },
  resultText: { fontSize: 14, fontWeight: '600' },
  button: { backgroundColor: colors.primary, borderRadius: 8, paddingVertical: 14, alignItems: 'center', marginTop: 16 },
  buttonText: { color: colors.white, fontSize: 16, fontWeight: '600' },
});
