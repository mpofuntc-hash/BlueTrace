import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, Alert, Picker } from 'react-native';
import { CaptureModule } from '@bluetrace/shared';
import { enqueueRecord, getCachedSites, getCachedAreas, getSession } from '../lib/storage';
import { colors } from '../styles';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../App';

type Props = NativeStackScreenProps<RootStackParamList, 'Handover'>;

export default function HandoverScreen({ route, navigation }: Props) {
  const [shift, setShift] = useState('Day');
  const [tasksTotal, setTasksTotal] = useState('0');
  const [tasksCompleted, setTasksCompleted] = useState('0');
  const [notes, setNotes] = useState('');
  const [clientName, setClientName] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    setSaving(true);
    const session = await getSession();
    const sites = await getCachedSites();
    const siteId = sites[0]?.id || 'unknown';

    await enqueueRecord(CaptureModule.HANDOVER, {
      siteId,
      userId: session?.userId,
      areaId: route.params?.areaId || null,
      shift,
      handoverDate: new Date().toISOString(),
      status: 'READY',
      tasksTotal: parseInt(tasksTotal) || 0,
      tasksCompleted: parseInt(tasksCompleted) || 0,
      notes,
      clientName: clientName || null,
      clientSignedOff: !!clientName,
      supervisorVerified: false,
    });

    setSaving(false);
    setSaved(true);
    setTimeout(() => navigation.goBack(), 1500);
  }

  if (saved) {
    return (
      <View style={styles.center}>
        <Text style={styles.icon}>✅</Text>
        <Text style={styles.savedText}>Handover saved to offline queue</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16 }}>
      <Text style={styles.label}>Shift</Text>
      <View style={styles.pickerRow}>
        {['Day', 'Night'].map(s => (
          <TouchableOpacity
            key={s}
            style={[styles.pickerBtn, shift === s && styles.pickerActive]}
            onPress={() => setShift(s)}
          >
            <Text style={[styles.pickerText, shift === s && styles.pickerTextActive]}>{s}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>Tasks Total</Text>
          <TextInput style={styles.input} value={tasksTotal} onChangeText={setTasksTotal} keyboardType="numeric" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>Tasks Completed</Text>
          <TextInput style={styles.input} value={tasksCompleted} onChangeText={setTasksCompleted} keyboardType="numeric" />
        </View>
      </View>

      <Text style={styles.label}>Client Sign-off Name (optional)</Text>
      <TextInput style={styles.input} value={clientName} onChangeText={setClientName} placeholder="Client representative name" placeholderTextColor="#94a3b8" />

      <Text style={styles.label}>Notes</Text>
      <TextInput style={styles.textArea} value={notes} onChangeText={setNotes} placeholder="Handover notes..." placeholderTextColor="#94a3b8" multiline />

      <TouchableOpacity style={styles.button} onPress={handleSave} disabled={saving}>
        <Text style={styles.buttonText}>{saving ? 'Saving...' : 'Save Handover'}</Text>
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
  row: { flexDirection: 'row', gap: 12 },
  pickerRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  pickerBtn: { flex: 1, paddingVertical: 12, borderRadius: 8, borderWidth: 1, borderColor: colors.slate300, alignItems: 'center', backgroundColor: colors.white },
  pickerActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  pickerText: { fontSize: 14, fontWeight: '600', color: colors.slate700 },
  pickerTextActive: { color: colors.white },
  button: { backgroundColor: colors.primary, borderRadius: 8, paddingVertical: 14, alignItems: 'center', marginTop: 16 },
  buttonText: { color: colors.white, fontSize: 16, fontWeight: '600' },
});
