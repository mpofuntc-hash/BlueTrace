import { Accelerometer, Gyroscope } from 'expo-sensors';

// ============================================================
// OFFLINE MOTION TRACKING — Fail-safe proof of presence
// Prevents users from cheating by scanning QR codes without
// physically being at the location
// ============================================================

export interface MotionSnapshot {
  accelerometer: { x: number; y: number; z: number } | null;
  gyroscope: { x: number; y: number; z: number } | null;
  timestamp: number;
  movementScore: number; // 0-100, higher = more movement detected
}

export interface MotionVerificationResult {
  verified: boolean;
  movementScore: number;
  snapshots: MotionSnapshot[];
  duration: number; // ms
  reason: string;
}

// Track motion for a minimum duration to verify physical presence
// The idea: a user walking to a QR code will produce accelerometer/gyro movement
// A stationary phone (e.g. on a desk) will have very low movement
const MOVEMENT_THRESHOLD = 15; // minimum movement score required
const MIN_TRACKING_DURATION = 3000; // 3 seconds of tracking
const SNAPSHOT_INTERVAL = 200; // capture every 200ms

export async function verifyMotionPresence(
  durationMs: number = MIN_TRACKING_DURATION
): Promise<MotionVerificationResult> {
  const snapshots: MotionSnapshot[] = [];
  const startTime = Date.now();

  // Enable sensors
  Accelerometer.setUpdateInterval(SNAPSHOT_INTERVAL);
  Gyroscope.setUpdateInterval(SNAPSHOT_INTERVAL);

  let lastAccel: { x: number; y: number; z: number } | null = null;
  let lastGyro: { x: number; y: number; z: number } | null = null;
  let totalMovement = 0;

  return new Promise((resolve) => {
    let accelSub: { remove: () => void } | null = null;
    let gyroSub: { remove: () => void } | null = null;

    let currentAccel: { x: number; y: number; z: number } | null = null;
    let currentGyro: { x: number; y: number; z: number } | null = null;

    accelSub = Accelerometer.addListener((data) => {
      currentAccel = data;
    });

    gyroSub = Gyroscope.addListener((data) => {
      currentGyro = data;
    });

    const interval = setInterval(() => {
      const elapsed = Date.now() - startTime;

      // Calculate movement delta
      let movementDelta = 0;
      if (currentAccel && lastAccel) {
        movementDelta += Math.abs(currentAccel.x - lastAccel.x);
        movementDelta += Math.abs(currentAccel.y - lastAccel.y);
        movementDelta += Math.abs(currentAccel.z - lastAccel.z);
      }
      if (currentGyro && lastGyro) {
        movementDelta += Math.abs(currentGyro.x - lastGyro.x) * 10;
        movementDelta += Math.abs(currentGyro.y - lastGyro.y) * 10;
        movementDelta += Math.abs(currentGyro.z - lastGyro.z) * 10;
      }

      totalMovement += movementDelta;

      const snapshot: MotionSnapshot = {
        accelerometer: currentAccel,
        gyroscope: currentGyro,
        timestamp: Date.now(),
        movementScore: Math.min(100, movementDelta * 50),
      };
      snapshots.push(snapshot);

      lastAccel = currentAccel;
      lastGyro = currentGyro;

      if (elapsed >= durationMs) {
        clearInterval(interval);
        accelSub?.remove();
        gyroSub?.remove();

        const avgMovement = totalMovement / snapshots.length * 50;
        const movementScore = Math.min(100, avgMovement);

        const result: MotionVerificationResult = {
          verified: movementScore >= MOVEMENT_THRESHOLD,
          movementScore,
          snapshots: snapshots.slice(-10), // keep last 10 snapshots
          duration: elapsed,
          reason: movementScore >= MOVEMENT_THRESHOLD
            ? 'Movement detected — physical presence verified'
            : 'Insufficient movement detected — possible stationary scan',
        };

        resolve(result);
      }
    }, SNAPSHOT_INTERVAL);
  });
}

// Quick motion check — just grab a single snapshot
export async function quickMotionCheck(): Promise<MotionSnapshot | null> {
  try {
    Accelerometer.setUpdateInterval(100);
    return new Promise((resolve) => {
      const sub = Accelerometer.addListener((data) => {
        sub.remove();
        resolve({
          accelerometer: data,
          gyroscope: null,
          timestamp: Date.now(),
          movementScore: 0,
        });
      });

      // Timeout after 1 second
      setTimeout(() => {
        sub.remove();
        resolve(null);
      }, 1000);
    });
  } catch {
    return null;
  }
}
