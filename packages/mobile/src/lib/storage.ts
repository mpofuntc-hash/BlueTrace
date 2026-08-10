import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import * as Network from 'expo-network';
import { CaptureModule } from '@bluetrace/shared';

// ============================================================
// TYPES
// ============================================================

export interface QueuedRecord {
  clientId: string;
  module: CaptureModule;
  data: Record<string, unknown>;
  photos?: string[];
  createdAt: string;
  status: 'pending' | 'syncing' | 'synced' | 'failed';
  attempts: number;
  lastError?: string;
}

export interface AuthSession {
  token: string;
  userId: string;
  email: string;
  name: string;
  role: string;
  organizationId: string;
}

// ============================================================
// SECURE STORAGE (auth token)
// ============================================================

const TOKEN_KEY = 'bluetrace_token';
const SESSION_KEY = 'bluetrace_session';

export async function saveSession(session: AuthSession): Promise<void> {
  await SecureStore.setItemAsync(TOKEN_KEY, session.token);
  await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export async function getSession(): Promise<AuthSession | null> {
  try {
    const token = await SecureStore.getItemAsync(TOKEN_KEY);
    if (!token) return null;
    const sessionStr = await AsyncStorage.getItem(SESSION_KEY);
    if (!sessionStr) return null;
    return JSON.parse(sessionStr) as AuthSession;
  } catch {
    return null;
  }
}

export async function clearSession(): Promise<void> {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
  await AsyncStorage.removeItem(SESSION_KEY);
}

// ============================================================
// OFFLINE QUEUE (AsyncStorage)
// ============================================================

const QUEUE_KEY = 'bluetrace_sync_queue';

export async function getQueue(): Promise<QueuedRecord[]> {
  const str = await AsyncStorage.getItem(QUEUE_KEY);
  if (!str) return [];
  return JSON.parse(str) as QueuedRecord[];
}

export async function saveQueue(queue: QueuedRecord[]): Promise<void> {
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
}

export async function enqueueRecord(
  module: CaptureModule,
  data: Record<string, unknown>,
  photos?: string[]
): Promise<QueuedRecord> {
  const queue = await getQueue();
  const record: QueuedRecord = {
    clientId: `${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
    module,
    data,
    photos,
    createdAt: new Date().toISOString(),
    status: 'pending',
    attempts: 0,
  };
  queue.push(record);
  await saveQueue(queue);
  return record;
}

export async function updateRecordInQueue(
  clientId: string,
  updates: Partial<QueuedRecord>
): Promise<void> {
  const queue = await getQueue();
  const idx = queue.findIndex(r => r.clientId === clientId);
  if (idx >= 0) {
    queue[idx] = { ...queue[idx], ...updates };
    await saveQueue(queue);
  }
}

export async function removeRecordFromQueue(clientId: string): Promise<void> {
  const queue = await getQueue();
  const filtered = queue.filter(r => r.clientId !== clientId);
  await saveQueue(filtered);
}

export async function getPendingCount(): Promise<number> {
  const queue = await getQueue();
  return queue.filter(r => r.status === 'pending' || r.status === 'failed').length;
}

// ============================================================
// NETWORK DETECTION
// ============================================================

export async function isOnline(): Promise<boolean> {
  const state = await Network.getNetworkStateAsync();
  return state.isConnected && state.isInternetReachable;
}

// ============================================================
// SYNC ENGINE
// ============================================================

const API_BASE = 'http://localhost:3000'; // Change to production URL

let isSyncing = false;

export async function syncQueue(
  onProgress?: (synced: number, total: number) => void
): Promise<{ synced: number; failed: number }> {
  if (isSyncing) return { synced: 0, failed: 0 };

  const session = await getSession();
  if (!session) return { synced: 0, failed: 0 };

  const online = await isOnline();
  if (!online) return { synced: 0, failed: 0 };

  isSyncing = true;

  try {
    const queue = await getQueue();
    const pending = queue.filter(r => r.status === 'pending' || r.status === 'failed');

    if (pending.length === 0) return { synced: 0, failed: 0 };

    // Mark as syncing
    for (const record of pending) {
      await updateRecordInQueue(record.clientId, { status: 'syncing' });
    }

    // Push to server
    const response = await fetch(`${API_BASE}/api/sync`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${session.token}`,
      },
      body: JSON.stringify({
        deviceId: 'mobile-device', // TODO: get real device ID
        records: pending.map(r => ({
          clientId: r.clientId,
          module: r.module,
          data: r.data,
          photos: r.photos,
          createdAt: r.createdAt,
        })),
      }),
    });

    const result = await response.json();
    let synced = 0;
    let failed = 0;

    if (result.results) {
      for (const res of result.results) {
        if (res.status === 'synced') {
          await removeRecordFromQueue(res.clientId);
          synced++;
        } else {
          await updateRecordInQueue(res.clientId, {
            status: 'failed',
            attempts: (pending.find(r => r.clientId === res.clientId)?.attempts || 0) + 1,
            lastError: res.error || 'Unknown error',
          });
          failed++;
        }
      }
    }

    if (onProgress) onProgress(synced, pending.length);
    return { synced, failed };
  } catch (err) {
    // Mark all as failed
    const queue = await getQueue();
    for (const record of queue.filter(r => r.status === 'syncing')) {
      await updateRecordInQueue(record.clientId, {
        status: 'failed',
        attempts: record.attempts + 1,
        lastError: String(err),
      });
    }
    return { synced: 0, failed: pending.length };
  } finally {
    isSyncing = false;
  }
}

// Auto-sync when online
let syncInterval: ReturnType<typeof setInterval> | null = null;

export function startAutoSync(intervalMs: number = 30000): void {
  if (syncInterval) return;
  syncInterval = setInterval(async () => {
    const online = await isOnline();
    if (online) {
      const pending = await getPendingCount();
      if (pending > 0) {
        await syncQueue();
      }
    }
  }, intervalMs);
}

export function stopAutoSync(): void {
  if (syncInterval) {
    clearInterval(syncInterval);
    syncInterval = null;
  }
}

// ============================================================
// API CLIENT
// ============================================================

export async function apiLogin(email: string, password: string): Promise<AuthSession | null> {
  // The web app uses next-auth credentials provider
  // Mobile app needs to authenticate and get a session token
  // We'll create a mobile-specific auth endpoint
  const response = await fetch(`${API_BASE}/api/auth/mobile`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) return null;

  const data = await response.json();
  if (!data.session) return null;

  await saveSession(data.session);
  return data.session as AuthSession;
}

export async function apiFetch<T>(path: string, options?: RequestInit): Promise<T | null> {
  const session = await getSession();
  if (!session) return null;

  const online = await isOnline();
  if (!online) return null;

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${session.token}`,
      ...options?.headers,
    },
  });

  if (!response.ok) return null;
  return response.json() as Promise<T>;
}

// ============================================================
// CACHED SITE/AREA DATA (for offline use)
// ============================================================

const SITES_KEY = 'bluetrace_sites';
const AREAS_KEY = 'bluetrace_areas';

export async function cacheSites(sites: any[]): Promise<void> {
  await AsyncStorage.setItem(SITES_KEY, JSON.stringify(sites));
}

export async function getCachedSites(): Promise<any[]> {
  const str = await AsyncStorage.getItem(SITES_KEY);
  if (!str) return [];
  return JSON.parse(str);
}

export async function cacheAreas(siteId: string, areas: any[]): Promise<void> {
  const all = await getCachedAreas();
  all[siteId] = areas;
  await AsyncStorage.setItem(AREAS_KEY, JSON.stringify(all));
}

export async function getCachedAreas(): Promise<Record<string, any[]>> {
  const str = await AsyncStorage.getItem(AREAS_KEY);
  if (!str) return {};
  return JSON.parse(str);
}
