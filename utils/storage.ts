// storage.ts - AsyncStorage and SecureStore wrappers for persisting app state
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import type { DailyTask } from "./taskGenerator";

// ─── Keys ────────────────────────────────────────────────────────────────────
const KEYS = {
  USER_PROFILE: "empower_user_profile",
  TASK_PREFIX: "empower_task_",
  LOCK_UNTIL: "empower_lock_until",
  STATS: "empower_stats",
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
    const data = await AsyncStorage.getItem(KEYS.USER_PROFILE);
    if (!data) return { ...DEFAULT_PROFILE, createdAt: Date.now() };
    return JSON.parse(data) as UserProfile;
  } catch {
    return { ...DEFAULT_PROFILE, createdAt: Date.now() };
  }
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  await AsyncStorage.setItem(KEYS.USER_PROFILE, JSON.stringify(profile));
}

// ─── Daily Task ───────────────────────────────────────────────────────────────
export async function getDailyTask(dateKey: string): Promise<DailyTask | null> {
  try {
    const data = await AsyncStorage.getItem(KEYS.TASK_PREFIX + dateKey);
    if (!data) return null;
    return JSON.parse(data) as DailyTask;
  } catch {
    return null;
  }
}

export async function saveDailyTask(dateKey: string, task: DailyTask): Promise<void> {
  await AsyncStorage.setItem(KEYS.TASK_PREFIX + dateKey, JSON.stringify(task));
}

// ─── Lock State (SecureStore for persistence across restarts) ─────────────────
// SecureStore doesn't work on web, fall back to AsyncStorage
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
    const val = await secureGet(KEYS.LOCK_UNTIL);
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
}
