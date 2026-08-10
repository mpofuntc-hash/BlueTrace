import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { MODULE_LABELS, MODULE_ICONS, CaptureModule } from '@bluetrace/shared';
import { colors } from '../styles';
import type { AuthSession } from '../lib/storage';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../App';

interface Props extends NativeStackScreenProps<RootStackParamList, 'Home'> {
  session: AuthSession;
  onLogout: () => void;
  pendingCount: number;
  online: boolean;
}

const modules: Array<{ key: string; route: keyof RootStackParamList; icon: string; label: string }> = [
  { key: CaptureModule.QR_SCAN, route: 'QRScan', icon: MODULE_ICONS[CaptureModule.QR_SCAN], label: MODULE_LABELS[CaptureModule.QR_SCAN] },
  { key: CaptureModule.HANDOVER, route: 'Handover', icon: MODULE_ICONS[CaptureModule.HANDOVER], label: MODULE_LABELS[CaptureModule.HANDOVER] },
  { key: CaptureModule.PPE, route: 'PPE', icon: MODULE_ICONS[CaptureModule.PPE], label: MODULE_LABELS[CaptureModule.PPE] },
  { key: CaptureModule.REMEDIAL, route: 'Remedial', icon: MODULE_ICONS[CaptureModule.REMEDIAL], label: MODULE_LABELS[CaptureModule.REMEDIAL] },
  { key: CaptureModule.CCV, route: 'CCV', icon: MODULE_ICONS[CaptureModule.CCV], label: MODULE_LABELS[CaptureModule.CCV] },
  { key: CaptureModule.HYGIENE, route: 'Hygiene', icon: MODULE_ICONS[CaptureModule.HYGIENE], label: MODULE_LABELS[CaptureModule.HYGIENE] },
  { key: CaptureModule.NCR, route: 'NCR', icon: MODULE_ICONS[CaptureModule.NCR], label: MODULE_LABELS[CaptureModule.NCR] },
  { key: CaptureModule.IINM, route: 'IINM', icon: MODULE_ICONS[CaptureModule.IINM], label: MODULE_LABELS[CaptureModule.IINM] },
];

export default function HomeScreen({ navigation, session, onLogout, pendingCount, online }: Props) {
  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      {/* User info */}
      <View style={styles.userCard}>
        <View>
          <Text style={styles.userName}>{session.name}</Text>
          <Text style={styles.userEmail}>{session.email}</Text>
          <Text style={styles.userRole}>{session.role.replace(/_/g, ' ')}</Text>
        </View>
      </View>

      {/* Sync status */}
      <TouchableOpacity
        style={styles.syncCard}
        onPress={() => navigation.navigate('Sync')}
      >
        <View style={{ flex: 1 }}>
          <Text style={styles.syncTitle}>
            {online ? '🟢 Online' : '🟡 Offline'} — {pendingCount > 0 ? `${pendingCount} pending sync` : 'All synced'}
          </Text>
          <Text style={styles.syncSub}>
            {online ? 'Records auto-sync when available' : 'Records will sync when network is available'}
          </Text>
        </View>
        {pendingCount > 0 && <Text style={styles.syncArrow}>→</Text>}
      </TouchableOpacity>

      {/* Module grid */}
      <Text style={styles.sectionTitle}>Capture Modules</Text>
      <View style={styles.grid}>
        {modules.map((mod) => (
          <TouchableOpacity
            key={mod.key}
            style={styles.moduleCard}
            onPress={() => navigation.navigate(mod.route as any)}
          >
            <Text style={styles.moduleIcon}>{mod.icon}</Text>
            <Text style={styles.moduleLabel}>{mod.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Logout */}
      <TouchableOpacity style={styles.logoutButton} onPress={onLogout}>
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.slate50 },
  userCard: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  userName: { fontSize: 20, fontWeight: '700', color: colors.white },
  userEmail: { fontSize: 14, color: colors.primaryLight, marginTop: 2 },
  userRole: { fontSize: 12, color: colors.primaryLight, marginTop: 4, textTransform: 'capitalize' },
  syncCard: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: colors.slate200,
    flexDirection: 'row',
    alignItems: 'center',
  },
  syncTitle: { fontSize: 15, fontWeight: '600', color: colors.slate900 },
  syncSub: { fontSize: 12, color: colors.slate500, marginTop: 2 },
  syncArrow: { fontSize: 20, color: colors.slate300 },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: colors.slate900, marginBottom: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  moduleCard: {
    width: '47%',
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  moduleIcon: { fontSize: 32, marginBottom: 8 },
  moduleLabel: { fontSize: 13, fontWeight: '600', color: colors.slate700, textAlign: 'center' },
  logoutButton: {
    marginTop: 24,
    backgroundColor: colors.white,
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.red,
  },
  logoutText: { color: colors.red, fontSize: 16, fontWeight: '600' },
});
