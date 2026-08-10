import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { CaptureModule, IINMType } from '@bluetrace/shared';
import { enqueueRecord, getCachedSites, getSession } from '../lib/storage';
import { colors } from '../styles';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../App';

type Props = NativeStackScreenProps<RootStackParamList, 'IINM'>;

export default function IINMScreen({ navigation }: Props) {
  const [type, setType] = useState<string>(IINMType.INCIDENT);
  const [severity, setSeverity] = useState('Medium');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [personsInvolved, setPersonsInvolved] = useState('');
  const [immediateAction, setImmediateAction] = useState('');
  const [reportedTo, setReportedTo] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function handleSave() {
    if (!location || !description) return;
    setSaving(true);
    const session = await getSession();
    const sites = await getCachedSites();

    await enqueueRecord(CaptureModule.IINM, {
      siteId: sites[0]?.id || 'unknown',
      userId: session?.userId,
      reportDate: new Date().toISOString(),
      type,
      severity,
      location,
      description,
      personsInvolved: personsInvolved || null,
      immediateAction: immediateAction || null,
      rootCause: null,
      status: 'REPORTED',
      reportedTo: reportedTo || null,
    });

    setSaving(false);
    setSaved(true);
    setTimeout(() => navigation.goBack(), 1500);
  }

  if (saved) {
    return (
      <View style={styles.center}>
        <Text style={styles.icon}>✅</Text>
        <Text style={styles.savedText}>IINM report saved to offline queue</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Text style={styles.label}>Type *</Text>
      <View style={styles.pickerRow}>
        {[IINMType.INJURY, IINMType.INCIDENT, IINMType.NEAR_MISS].map(t => (
          <TouchableOpacity key={t} style={[styles.pickerBtn, type === t && styles.pickerActive]} onPress={() => setType(t)}>
            <Text style={[styles.pickerText, type === t && styles.pickerTextActive]}>{t.replace(/_/g, ' ')}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Severity</Text>
      <View style={styles.pickerRow}>
        {['High', 'Medium', 'Low'].map(s => (
          <TouchableOpacity key={s} style={[styles.pickerBtn, severity === s && styles.pickerActive]} onPress={() => setSeverity(s)}>
            <Text style={[styles.pickerText, severity === s && styles.pickerTextActive]}>{s}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Location *</Text>
      <TextInput style={styles.input} value={location} onChangeText={setLocation} placeholder="e.g. Chemical Store Room" placeholderTextColor="#94a3b8" />

      <Text style={styles.label}>Description *</Text>
      <TextInput style={styles.textArea} value={description} onChangeText={setDescription} placeholder="What happened? Describe the event..." placeholderTextColor="#94a3b8" multiline />

      <Text style={styles.label}>Persons Involved</Text>
      <TextInput style={styles.input} value={personsInvolved} onChangeText={setPersonsInvolved} placeholder="Names of people involved" placeholderTextColor="#94a3b8" />

      <Text style={styles.label}>Immediate Action Taken</Text>
      <TextInput style={styles.textArea} value={immediateAction} onChangeText={setImmediateAction} placeholder="What was done immediately?" placeholderTextColor="#94a3b8" multiline />

      <Text style={styles.label}>Reported To</Text>
      <TextInput style={styles.input} value={reportedTo} onChangeText={setReportedTo} placeholder="Supervisor or manager name" placeholderTextColor="#94a3b8" />

      <TouchableOpacity style={styles.button} onPress={handleSave} disabled={saving || !location || !description}>
        <Text style={styles.buttonText}>{saving ? 'Saving...' : 'Submit Report'}</Text>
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
  pickerText: { fontSize: 13, fontWeight: '600', color: colors.slate700 },
  pickerTextActive: { color: colors.white },
  button: { backgroundColor: colors.primary, borderRadius: 8, paddingVertical: 14, alignItems: 'center', marginTop: 16 },
  buttonText: { color: colors.white, fontSize: 16, fontWeight: '600' },
});
