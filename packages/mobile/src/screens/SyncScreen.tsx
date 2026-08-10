import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, ActivityIndicator, RefreshControl } from 'react-native';
import { getQueue, syncQueue, isOnline, getPendingCount } from '../lib/storage';
import type { QueuedRecord } from '../lib/storage';
import { MODULE_LABELS } from '@bluetrace/shared';
import { colors } from '../styles';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../App';

type Props = NativeStackScreenProps<RootStackParamList, 'Sync'>;

export default function SyncScreen({}: Props) {
  const [queue, setQueue] = useState<QueuedRecord[]>([]);
  const [online, setOnline] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [result, setResult] = useState<{ synced: number; failed: number } | null>(null);

  const load = useCallback(async () => {
    const q = await getQueue();
    setQueue(q);
    const net = await isOnline();
    setOnline(net);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function handleSync() {
    setSyncing(true);
    setResult(null);
    const res = await syncQueue();
    setResult(res);
    setSyncing(false);
    await load();
  }

  async function handleRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  const pending = queue.filter(r => r.status === 'pending' || r.status === 'failed');
  const synced = queue.filter(r => r.status === 'synced');

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
    >
      {/* Status banner */}
      <View style={[styles.banner, { backgroundColor: online ? colors.greenLight : colors.amberLight }]}>
        <Text style={styles.bannerText}>
          {online ? '🟢 Online — ready to sync' : '🟡 Offline — records will sync when network returns'}
        </Text>
      </View>

      {/* Sync button */}
      <TouchableOpacity
        style={[styles.syncButton, !online && { opacity: 0.5 }]}
        onPress={handleSync}
        disabled={!online || syncing || pending.length === 0}
      >
        {syncing ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <Text style={styles.syncButtonText}>
            {pending.length > 0 ? `Sync ${pending.length} Records` : 'All Records Synced'}
          </Text>
        )}
      </TouchableOpacity>

      {result && (
        <View style={styles.resultCard}>
          <Text style={styles.resultText}>
            ✅ {result.synced} synced {result.failed > 0 && `| ❌ ${result.failed} failed`}
          </Text>
        </View>
      )}

      {/* Queue list */}
      <Text style={styles.sectionTitle}>Pending ({pending.length})</Text>
      {pending.length === 0 ? (
        <Text style={styles.empty}>No pending records</Text>
      ) : (
        pending.map((r) => (
          <View key={r.clientId} style={styles.recordCard}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={styles.recordModule}>
                {MODULE_LABELS[r.module as keyof typeof MODULE_LABELS] || r.module}
              </Text>
              <Text style={[styles.badge, r.status === 'failed' ? styles.badgeRed : styles.badgeAmber]}>
                {r.status}
              </Text>
            </View>
            <Text style={styles.recordDate}>
              {new Date(r.createdAt).toLocaleString()} · {r.attempts} attempts
            </Text>
            {r.lastError && <Text style={styles.recordError}>{r.lastError}</Text>}
          </View>
        ))
      )}

      {synced.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Recently Synced ({synced.length})</Text>
          {synced.map((r) => (
            <View key={r.clientId} style={styles.recordCard}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={styles.recordModule}>
                  {MODULE_LABELS[r.module as keyof typeof MODULE_LABELS] || r.module}
                </Text>
                <Text style={[styles.badge, styles.badgeGreen]}>synced</Text>
              </View>
              <Text style={styles.recordDate}>{new Date(r.createdAt).toLocaleString()}</Text>
            </View>
          ))}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.slate50, padding: 16 },
  banner: {
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  bannerText: { fontSize: 14, fontWeight: '500' },
  syncButton: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  syncButtonText: { color: colors.white, fontSize: 16, fontWeight: '600' },
  resultCard: {
    backgroundColor: colors.greenLight,
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  resultText: { fontSize: 14, fontWeight: '600', color: colors.green },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: colors.slate900, marginBottom: 8, marginTop: 16 },
  empty: { fontSize: 14, color: colors.slate500 },
  recordCard: {
    backgroundColor: colors.white,
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: colors.slate200,
  },
  recordModule: { fontSize: 14, fontWeight: '600', color: colors.slate900 },
  recordDate: { fontSize: 12, color: colors.slate500, marginTop: 4 },
  recordError: { fontSize: 12, color: colors.red, marginTop: 4 },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, fontSize: 11, fontWeight: '600', overflow: 'hidden' },
  badgeGreen: { backgroundColor: colors.greenLight, color: colors.green },
  badgeRed: { backgroundColor: colors.redLight, color: colors.red },
  badgeAmber: { backgroundColor: colors.amberLight, color: colors.amber },
});
