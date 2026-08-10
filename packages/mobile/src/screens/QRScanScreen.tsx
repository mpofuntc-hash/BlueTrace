import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { BarCodeScanner } from 'expo-barcode-scanner';
import * as Location from 'expo-location';
import { CaptureModule } from '@bluetrace/shared';
import { enqueueRecord, getSession, isOnline } from '../lib/storage';
import { verifyMotionPresence, type MotionVerificationResult } from '../lib/motion';
import { colors } from '../styles';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../App';

type Props = NativeStackScreenProps<RootStackParamList, 'QRScan'>;

export default function QRScanScreen({ navigation }: Props) {
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [scanned, setScanned] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [motionResult, setMotionResult] = useState<MotionVerificationResult | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    (async () => {
      const { status } = await BarCodeScanner.requestPermissionsAsync();
      setHasPermission(status === 'granted');
    })();
  }, []);

  async function handleBarCodeScanned({ data }: { data: string }) {
    setScanned(true);
    setVerifying(true);

    // Start motion tracking for 3 seconds to verify physical presence
    const result = await verifyMotionPresence(3000);
    setMotionResult(result);

    // Try to get GPS
    let gpsLat: number | null = null;
    let gpsLng: number | null = null;
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({});
        gpsLat = loc.coords.latitude;
        gpsLng = loc.coords.longitude;
      }
    } catch {}

    const session = await getSession();
    const online = await isOnline();

    // Enqueue QR scan record
    await enqueueRecord(CaptureModule.QR_SCAN, {
      qrCode: data,
      qrCodeId: null, // server will resolve
      areaId: null,
      gpsLat,
      gpsLng,
      motionVerified: result.verified,
      motionData: {
        movementScore: result.movementScore,
        snapshots: result.snapshots,
        duration: result.duration,
      },
      deviceInfo: {
        platform: 'mobile',
        offline: !online,
      },
      userId: session?.userId,
    });

    setVerifying(false);
    setSaved(true);
  }

  function reset() {
    setScanned(false);
    setVerifying(false);
    setMotionResult(null);
    setSaved(false);
  }

  if (hasPermission === null) {
    return <View style={styles.center}><Text>Requesting camera permission...</Text></View>;
  }

  if (hasPermission === false) {
    return (
      <View style={styles.center}>
        <Text>No access to camera</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {!scanned && (
        <BarCodeScanner
          onBarCodeScanned={handleBarCodeScanned}
          style={StyleSheet.absoluteFillObject}
        />
      )}

      {!scanned && (
        <View style={styles.overlay}>
          <View style={styles.scanFrame} />
          <Text style={styles.scanHint}>Point camera at the area QR code</Text>
        </View>
      )}

      {scanned && verifying && (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.verifyingText}>Verifying physical presence...</Text>
          <Text style={styles.verifyingSub}>Tracking motion sensors (fail-safe)</Text>
        </View>
      )}

      {scanned && !verifying && saved && (
        <View style={styles.center}>
          <Text style={styles.icon}>{motionResult?.verified ? '✅' : '⚠️'}</Text>
          <Text style={styles.resultTitle}>
            {motionResult?.verified ? 'Presence Verified!' : 'Low Movement Detected'}
          </Text>
          <Text style={styles.resultDetail}>
            Movement score: {motionResult?.movementScore.toFixed(0)}/100
          </Text>
          <Text style={styles.resultReason}>{motionResult?.reason}</Text>

          <Text style={styles.savedText}>✓ QR scan saved to offline queue</Text>

          <TouchableOpacity style={styles.button} onPress={reset}>
            <Text style={styles.buttonText}>Scan Another</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.secondaryButton} onPress={() => navigation.goBack()}>
            <Text style={styles.secondaryText}>Done</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.dark },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanFrame: {
    width: 250,
    height: 250,
    borderWidth: 2,
    borderColor: colors.primary,
    borderRadius: 16,
    backgroundColor: 'transparent',
  },
  scanHint: {
    color: colors.white,
    fontSize: 14,
    marginTop: 16,
  },
  verifyingText: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.slate900,
    marginTop: 16,
  },
  verifyingSub: {
    fontSize: 14,
    color: colors.slate500,
    marginTop: 4,
  },
  icon: { fontSize: 48, marginBottom: 12 },
  resultTitle: { fontSize: 20, fontWeight: '700', color: colors.slate900 },
  resultDetail: { fontSize: 14, color: colors.slate500, marginTop: 4 },
  resultReason: { fontSize: 13, color: colors.slate500, marginTop: 4, textAlign: 'center' },
  savedText: { color: colors.green, fontSize: 14, fontWeight: '600', marginTop: 16 },
  button: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingVertical: 14,
    paddingHorizontal: 32,
    marginTop: 24,
  },
  buttonText: { color: colors.white, fontSize: 16, fontWeight: '600' },
  secondaryButton: {
    marginTop: 12,
    paddingVertical: 14,
    paddingHorizontal: 32,
  },
  secondaryText: { color: colors.slate500, fontSize: 16 },
});
