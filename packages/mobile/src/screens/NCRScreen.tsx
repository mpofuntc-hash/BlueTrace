import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { CaptureModule } from '@bluetrace/shared';
import { enqueueRecord, getCachedSites, getSession } from '../lib/storage';
import { colors } from '../styles';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../App';

type Props = NativeStackScreenProps<RootStackParamList, 'NCR'>;

export default function NCRScreen({ navigation }: Props) {
  const [area, setArea] = useState('');
  const [nonConformance, setNonConformance] = useState('');
  const [severity, setSeverity] = useState('Medium');
  const [rootCause, setRootCause] = useState('');
  const [correctiveAction, setCorrectiveAction] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    if (!area || !nonConformance) return;
    setSaving(true);
    const session = await getSession();
    const sites = await getCachedSites();

    await enqueueRecord(CaptureModule.NCR, {
      siteId: sites[0]?.id || 'unknown',
      userId: session?.userId,
      ncrDate: new Date().toISOString(),
      ncrNumber: null, // server will generate
      area,
      nonConformance,
      severity,
      rootCause: rootCause || null,
      correctiveAction: correctiveAction || null,
      status: 'OPEN',
    });

    setSaving(false);
    setSaved(true);
    setTimeout(() => navigation.goBack(), 1500);
  }

  if (saved) {
    return (
      <View style={styles.center}>
        <Text style={styles.icon}>✅</Text>
        <Text style={styles.savedText}>NCR saved to offline queue</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      <Text style={styles.label}>Area *</Text>
      <TextInput style={styles.input} value={area} onChangeText={setArea} placeholder="e.g. Production Line 2" placeholderTextColor="#94a3b8" />

      <Text style={styles.label}>Non-Conformance *</Text>
      <TextInput style={styles.textArea} value={nonConformance} onChangeText={setNonConformance} placeholder="Describe the deviation from cleaning spec..." placeholderTextColor="#94a3b8" multiline />

      <Text style={styles.label}>Severity</Text>
      <View style={styles.pickerRow}>
        {['High', 'Medium', 'Low'].map(s => (
          <TouchableOpacity key={s} style={[styles.pickerBtn, severity === s && styles.pickerActive]} onPress={() => setSeverity(s)}>
            <Text style={[styles.pickerText, severity === s && styles.pickerTextActive]}>{s}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Root Cause (if known)</Text>
      <TextInput style={styles.textArea} value={rootCause} onChangeText={setRootCause} placeholder="What caused the non-conformance?" placeholderTextColor="#94a3b8" multiline />

      <Text style={styles.label}>Corrective Action</Text>
      <TextInput style={styles.textArea} value={correctiveAction} onChangeText={setCorrectiveAction} placeholder="What action is being taken?" placeholderTextColor="#94a3b8" multiline />

      <TouchableOpacity style={styles.button} onPress={handleSave} disabled={saving || !area || !nonConformance}>
        <Text style={styles.buttonText}>{saving ? 'Saving...' : 'Submit NCR'}</Text>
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
  textArea: { borderWidth: 1, borderColor: colors.slate300, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, backgroundColor: colors.white, minHeight: 80, textAlignVertical: 'top', marginBottom: 8 },
  pickerRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  pickerBtn: { flex: 1, paddingVertical: 12, borderRadius: 8, borderWidth: 1, borderColor: colors.slate300, alignItems: 'center', backgroundColor: colors.white },
  pickerActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  pickerText: { fontSize: 14, fontWeight: '600', color: colors.slate700 },
  pickerTextActive: { color: colors.white },
  button: { backgroundColor: colors.primary, borderRadius: 8, paddingVertical: 14, alignItems: 'center', marginTop: 16 },
  buttonText: { color: colors.white, fontSize: 16, fontWeight: '600' },
});
