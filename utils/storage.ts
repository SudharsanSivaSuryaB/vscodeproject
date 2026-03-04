// storage.ts - AsyncStorage and SecureStore wrappers for persisting app state
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import type { DailyTask, DailyQueue } from "./taskGenerator";

// ─── Keys ────────────────────────────────────────────────────────────────────
const KEYS = {
  USER_PROFILE: "celestial_user_profile",
  QUEUE_PREFIX: "celestial_queue_",
  LOCK_UNTIL: "celestial_lock_until",
} as const;

// ─── User Profile ─────────────────────────────────────────────────────────────
export interface UserProfile {
  name: string;
  createdAt: number;
  totalXP: number;
  currentStreak: number;
  longestStreak: number;
  tasksCompleted: number;
  tasksFailed: number;
  lastTaskDate: string | null; // YYYY-MM-DD
}

const DEFAULT_PROFILE: UserProfile = {
  name: "Warrior",
  createdAt: Date.now(),
  totalXP: 0,
  currentStreak: 0,
  longestStreak: 0,
  tasksCompleted: 0,
  tasksFailed: 0,
  lastTaskDate: null,
};

export async function getUserProfile(): Promise<UserProfile> {
  try {
    // Try new key first, then legacy key for migration
    let data = await AsyncStorage.getItem(KEYS.USER_PROFILE);
    if (!data) data = await AsyncStorage.getItem("empower_user_profile");
    if (!data) return { ...DEFAULT_PROFILE, createdAt: Date.now() };
    return JSON.parse(data) as UserProfile;
  } catch {
    return { ...DEFAULT_PROFILE, createdAt: Date.now() };
  }
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  await AsyncStorage.setItem(KEYS.USER_PROFILE, JSON.stringify(profile));
}

// ─── Daily Queue ──────────────────────────────────────────────────────────────
// Stores the full ordered set of 4 daily missions and which one is current.
// Falls back gracefully if stored data is in the old single-task format.
export async function getDailyQueue(dateKey: string): Promise<DailyQueue | null> {
  try {
    // Try new queue key
    let data = await AsyncStorage.getItem(KEYS.QUEUE_PREFIX + dateKey);
    // Try legacy key as fallback
    if (!data) data = await AsyncStorage.getItem("empower_task_" + dateKey);
    if (!data) return null;

    const parsed = JSON.parse(data);
    // New format: has a `tasks` array
    if (parsed && Array.isArray(parsed.tasks) && parsed.tasks.length > 0) {
      return parsed as DailyQueue;
    }
    // Old single-task format — return null so caller regenerates
    return null;
  } catch {
    return null;
  }
}

export async function saveDailyQueue(dateKey: string, queue: DailyQueue): Promise<void> {
  await AsyncStorage.setItem(KEYS.QUEUE_PREFIX + dateKey, JSON.stringify(queue));
}

// ─── Lock State (SecureStore for persistence across restarts) ─────────────────
async function secureSave(key: string, value: string): Promise<void> {
  if (Platform.OS === "web") {
    await AsyncStorage.setItem(key, value);
  } else {
    await SecureStore.setItemAsync(key, value);
  }
}

async function secureGet(key: string): Promise<string | null> {
  if (Platform.OS === "web") {
    return AsyncStorage.getItem(key);
  }
  return SecureStore.getItemAsync(key);
}

async function secureDelete(key: string): Promise<void> {
  if (Platform.OS === "web") {
    await AsyncStorage.removeItem(key);
  } else {
    await SecureStore.deleteItemAsync(key);
  }
}

export async function getLockUntil(): Promise<number | null> {
  try {
    // Try new key then legacy
    let val = await secureGet(KEYS.LOCK_UNTIL);
    if (!val) val = await secureGet("empower_lock_until");
    if (!val) return null;
    const ts = parseInt(val, 10);
    return isNaN(ts) ? null : ts;
  } catch {
    return null;
  }
}

export async function setLockUntil(timestamp: number): Promise<void> {
  await secureSave(KEYS.LOCK_UNTIL, timestamp.toString());
}

export async function clearLock(): Promise<void> {
  await secureDelete(KEYS.LOCK_UNTIL);
  // Also clear legacy key
  try { await secureDelete("empower_lock_until"); } catch {}
}
