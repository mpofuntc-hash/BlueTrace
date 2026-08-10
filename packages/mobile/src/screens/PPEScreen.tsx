import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { CaptureModule } from '@bluetrace/shared';
import { enqueueRecord, getCachedSites, getSession } from '../lib/storage';
import { colors } from '../styles';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../App';

type Props = NativeStackScreenProps<RootStackParamList, 'PPE'>;

interface PPEItem {
  name: string;
  issued: string;
  returned: string;
  condition: string;
  notes: string;
}

export default function PPEScreen({ navigation }: Props) {
  const [items, setItems] = useState<PPEItem[]>([
    { name: '', issued: '1', returned: '1', condition: 'Good', notes: '' },
  ]);
  const [discrepancies, setDiscrepancies] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  function addItem() {
    setItems([...items, { name: '', issued: '1', returned: '1', condition: 'Good', notes: '' }]);
  }

  function updateItem(idx: number, field: keyof PPEItem, value: string) {
    const updated = [...items];
    updated[idx] = { ...updated[idx], [field]: value };
    setItems(updated);
  }

  const allReturned = items.every(i => parseInt(i.returned) >= parseInt(i.issued));

  async function handleSave() {
    setSaving(true);
    const session = await getSession();
    const sites = await getCachedSites();

    await enqueueRecord(CaptureModule.PPE, {
      siteId: sites[0]?.id || 'unknown',
      userId: session?.userId,
      reconDate: new Date().toISOString(),
      items,
      allReturned,
      discrepancies: discrepancies || null,
    });

    setSaving(false);
    setSaved(true);
    setTimeout(() => navigation.goBack(), 1500);
  }

  if (saved) {
    return (
      <View style={styles.center}>
        <Text style={styles.icon}>✅</Text>
        <Text style={styles.savedText}>PPE Recon saved to offline queue</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Text style={styles.subtitle}>Record PPE and equipment issued vs returned</Text>

      {items.map((item, idx) => (
        <View key={idx} style={styles.itemCard}>
          <Text style={styles.itemTitle}>Item {idx + 1}</Text>
          <TextInput style={styles.input} value={item.name} onChangeText={v => updateItem(idx, 'name', v)} placeholder="Item name (e.g. Gloves, Goggles)" placeholderTextColor="#94a3b8" />
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.miniLabel}>Issued</Text>
              <TextInput style={styles.input} value={item.issued} onChangeText={v => updateItem(idx, 'issued', v)} keyboardType="numeric" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.miniLabel}>Returned</Text>
              <TextInput style={styles.input} value={item.returned} onChangeText={v => updateItem(idx, 'returned', v)} keyboardType="numeric" />
            </View>
          </View>
          <Text style={styles.miniLabel}>Condition</Text>
          <View style={styles.pickerRow}>
            {['Good', 'Damaged', 'Lost'].map(c => (
              <TouchableOpacity key={c} style={[styles.pickerBtn, item.condition === c && styles.pickerActive]} onPress={() => updateItem(idx, 'condition', c)}>
                <Text style={[styles.pickerText, item.condition === c && styles.pickerTextActive]}>{c}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TextInput style={styles.input} value={item.notes} onChangeText={v => updateItem(idx, 'notes', v)} placeholder="Notes (optional)" placeholderTextColor="#94a3b8" />
        </View>
      ))}

      <TouchableOpacity style={styles.addBtn} onPress={addItem}>
        <Text style={styles.addBtnText}>+ Add Item</Text>
      </TouchableOpacity>

      <Text style={styles.label}>Discrepancies</Text>
      <TextInput style={styles.textArea} value={discrepancies} onChangeText={setDiscrepancies} placeholder="Any missing or damaged items..." placeholderTextColor="#94a3b8" multiline />

      <View style={[styles.statusRow, { backgroundColor: allReturned ? colors.greenLight : colors.redLight }]}>
        <Text style={[styles.statusText, { color: allReturned ? colors.green : colors.red }]}>
          {allReturned ? '✓ All items returned' : '⚠ Items missing — discrepancies noted'}
        </Text>
      </View>

      <TouchableOpacity style={styles.button} onPress={handleSave} disabled={saving}>
        <Text style={styles.buttonText}>{saving ? 'Saving...' : 'Save PPE Recon'}</Text>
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
  itemCard: { backgroundColor: colors.white, borderRadius: 12, padding: 12, marginBottom: 12, borderWidth: 1, borderColor: colors.slate200 },
  itemTitle: { fontSize: 14, fontWeight: '600', color: colors.slate900, marginBottom: 8 },
  label: { fontSize: 14, fontWeight: '500', color: colors.slate700, marginBottom: 6, marginTop: 12 },
  miniLabel: { fontSize: 12, fontWeight: '500', color: colors.slate500, marginBottom: 4 },
  input: { borderWidth: 1, borderColor: colors.slate300, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8, fontSize: 14, backgroundColor: colors.white, marginBottom: 8 },
  textArea: { borderWidth: 1, borderColor: colors.slate300, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, backgroundColor: colors.white, minHeight: 80, textAlignVertical: 'top', marginBottom: 8 },
  row: { flexDirection: 'row', gap: 8 },
  pickerRow: { flexDirection: 'row', gap: 6, marginBottom: 8 },
  pickerBtn: { flex: 1, paddingVertical: 8, borderRadius: 6, borderWidth: 1, borderColor: colors.slate300, alignItems: 'center', backgroundColor: colors.white },
  pickerActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  pickerText: { fontSize: 12, fontWeight: '600', color: colors.slate700 },
  pickerTextActive: { color: colors.white },
  addBtn: { paddingVertical: 12, alignItems: 'center', borderWidth: 1, borderColor: colors.primary, borderRadius: 8, borderStyle: 'dashed', marginBottom: 16 },
  addBtnText: { color: colors.primary, fontSize: 14, fontWeight: '600' },
  statusRow: { borderRadius: 8, padding: 12, marginBottom: 16 },
  statusText: { fontSize: 14, fontWeight: '600' },
  button: { backgroundColor: colors.primary, borderRadius: 8, paddingVertical: 14, alignItems: 'center' },
  buttonText: { color: colors.white, fontSize: 16, fontWeight: '600' },
});
