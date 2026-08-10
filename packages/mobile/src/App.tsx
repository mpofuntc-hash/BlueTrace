import React, { useState, useEffect, useCallback } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaView, View, Text, ActivityIndicator, StyleSheet, StatusBar } from 'react-native';
import { getSession, clearSession, startAutoSync, stopAutoSync, getPendingCount, isOnline } from './lib/storage';
import type { AuthSession } from './lib/storage';

import LoginScreen from './screens/LoginScreen';
import HomeScreen from './screens/HomeScreen';
import QRScanScreen from './screens/QRScanScreen';
import HandoverScreen from './screens/HandoverScreen';
import PPEScreen from './screens/PPEScreen';
import RemedialScreen from './screens/RemedialScreen';
import CCVScreen from './screens/CCVScreen';
import HygieneScreen from './screens/HygieneScreen';
import NCRScreen from './screens/NCRScreen';
import IINMScreen from './screens/IINMScreen';
import SyncScreen from './screens/SyncScreen';

export type RootStackParamList = {
  Login: undefined;
  Home: undefined;
  QRScan: undefined;
  Handover: { areaId?: string; areaName?: string };
  PPE: undefined;
  Remedial: undefined;
  CCV: undefined;
  Hygiene: { areaId?: string; areaName?: string };
  NCR: undefined;
  IINM: undefined;
  Sync: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const [online, setOnline] = useState(true);

  useEffect(() => {
    async function init() {
      const s = await getSession();
      setSession(s);
      setLoading(false);
      if (s) {
        startAutoSync();
        const count = await getPendingCount();
        setPendingCount(count);
      }
    }
    init();
  }, []);

  useEffect(() => {
    const interval = setInterval(async () => {
      const count = await getPendingCount();
      setPendingCount(count);
      const net = await isOnline();
      setOnline(net);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleLogout = useCallback(async () => {
    stopAutoSync();
    await clearSession();
    setSession(null);
  }, []);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar barStyle="light-content" backgroundColor="#0f2a2d" />
        <ActivityIndicator size="large" color="#2d7f82" />
        <Text style={styles.loadingText}>BlueTrace</Text>
      </View>
    );
  }

  return (
    <NavigationContainer>
      <StatusBar barStyle="light-content" backgroundColor="#0f2a2d" />
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: '#0f2a2d' },
          headerTintColor: '#fff',
          headerTitleStyle: { fontWeight: '600' },
          headerRight: () => (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              {!online && <Text style={{ fontSize: 11, color: '#f59e0b' }}>Offline</Text>}
              {pendingCount > 0 && (
                <View style={styles.pendingBadge}>
                  <Text style={styles.pendingText}>{pendingCount}</Text>
                </View>
              )}
            </View>
          ),
        }}
      >
        {!session ? (
          <Stack.Screen name="Login" options={{ headerShown: false }}>
            {(props) => <LoginScreen {...props} onLogin={(s) => { setSession(s); startAutoSync(); }} />}
          </Stack.Screen>
        ) : (
          <>
            <Stack.Screen name="Home" options={{ title: 'BlueTrace', headerRight: () => null }}>
              {(props) => <HomeScreen {...props} session={session} onLogout={handleLogout} pendingCount={pendingCount} online={online} />}
            </Stack.Screen>
            <Stack.Screen name="QRScan" component={QRScanScreen} options={{ title: 'Scan QR Code' }} />
            <Stack.Screen name="Handover" component={HandoverScreen} options={{ title: 'Daily Handover' }} />
            <Stack.Screen name="PPE" component={PPEScreen} options={{ title: 'PPE & Equipment Recon' }} />
            <Stack.Screen name="Remedial" component={RemedialScreen} options={{ title: 'Remedials' }} />
            <Stack.Screen name="CCV" component={CCVScreen} options={{ title: 'Chemical Concentration' }} />
            <Stack.Screen name="Hygiene" component={HygieneScreen} options={{ title: 'Daily Hygiene Check' }} />
            <Stack.Screen name="NCR" component={NCRScreen} options={{ title: 'Non-Conformance Report' }} />
            <Stack.Screen name="IINM" component={IINMScreen} options={{ title: 'Injury / Incident / Near Miss' }} />
            <Stack.Screen name="Sync" component={SyncScreen} options={{ title: 'Sync Queue' }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0f2a2d',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 20,
    fontWeight: '700',
    color: '#2d7f82',
  },
  pendingBadge: {
    backgroundColor: '#f59e0b',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pendingText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
});
