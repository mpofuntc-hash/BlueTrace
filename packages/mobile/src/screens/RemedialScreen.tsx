import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { CaptureModule } from '@bluetrace/shared';
import { enqueueRecord, getCachedSites, getSession } from '../lib/storage';
import { colors } from '../styles';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../App';

type Props = NativeStackScreenProps<RootStackParamList, 'Remedial'>;

export default function RemedialScreen({ navigation }: Props) {
  const [area, setArea] = useState('');
  const [issue, setIssue] = useState('');
  const [action, setAction] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    if (!area || !issue) return;
    setSaving(true);
    const session = await getSession();
    const sites = await getCachedSites();

    await enqueueRecord(CaptureModule.REMEDIAL, {
      siteId: sites[0]?.id || 'unknown',
      userId: session?.userId,
      remedialDate: new Date().toISOString(),
      area,
      issue,
      action: action || null,
      status: 'OPEN',
      priority,
    });

    setSaving(false);
    setSaved(true);
    setTimeout(() => navigation.goBack(), 1500);
  }

  if (saved) {
    return (
      <View style={styles.center}>
        <Text style={styles.icon}>✅</Text>
        <Text style={styles.savedText}>Remedial saved to offline queue</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      <Text style={styles.label}>Area *</Text>
      <TextInput style={styles.input} value={area} onChangeText={setArea} placeholder="e.g. Packing Line 1" placeholderTextColor="#94a3b8" />

      <Text style={styles.label}>Issue *</Text>
      <TextInput style={styles.textArea} value={issue} onChangeText={setIssue} placeholder="What needs remediation?" placeholderTextColor="#94a3b8" multiline />

      <Text style={styles.label}>Corrective Action</Text>
      <TextInput style={styles.textArea} value={action} onChangeText={setAction} placeholder="Action taken or required" placeholderTextColor="#94a3b8" multiline />

      <Text style={styles.label}>Priority</Text>
      <View style={styles.pickerRow}>
        {['High', 'Medium', 'Low'].map(p => (
          <TouchableOpacity key={p} style={[styles.pickerBtn, priority === p && styles.pickerActive]} onPress={() => setPriority(p)}>
            <Text style={[styles.pickerText, priority === p && styles.pickerTextActive]}>{p}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={styles.button} onPress={handleSave} disabled={saving || !area || !issue}>
        <Text style={styles.buttonText}>{saving ? 'Saving...' : 'Save Remedial'}</Text>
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
