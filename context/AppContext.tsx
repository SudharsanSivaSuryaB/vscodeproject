// AppContext.tsx - Central state management for Empower Degree
// Manages: user profile, today's task, XP, streaks, and lock mode
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import { AppState, type AppStateStatus } from "react-native";
import {
  getUserProfile,
  saveUserProfile,
  getDailyTask,
  saveDailyTask,
  getLockUntil,
  setLockUntil,
  clearLock,
  type UserProfile,
} from "@/utils/storage";
import {
  generateTask,
  getTodayKey,
  type DailyTask,
} from "@/utils/taskGenerator";
import { XP_DEDUCTION } from "@/utils/levelCalculator";

// Default lock duration in milliseconds (2 hours)
const LOCK_DURATION_MS = 2 * 60 * 60 * 1000;
// Extension when app goes to background during lock (10 minutes)
const LOCK_EXTENSION_MS = 10 * 60 * 1000;

interface AppContextValue {
  profile: UserProfile | null;
  todayTask: DailyTask | null;
  lockUntil: number | null;
  isLocked: boolean;
  isLoading: boolean;
  acceptTask: () => Promise<void>;
  rejectTask: () => Promise<void>;
  completeTask: () => Promise<void>;
  failTask: () => Promise<void>;
  unlockApp: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [todayTask, setTodayTask] = useState<DailyTask | null>(null);
  const [lockUntil, setLockUntilState] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);
  const lockBackgroundRef = useRef<number | null>(null);

  // Derived: is the app currently locked?
  const isLocked = lockUntil !== null && lockUntil > Date.now();

  // ─── Initialize ────────────────────────────────────────────────────────────
  const initialize = useCallback(async () => {
    setIsLoading(true);
    try {
      const [userProfile, lockTs] = await Promise.all([
        getUserProfile(),
        getLockUntil(),
      ]);

      setProfile(userProfile);

      // Check if lock is still active
      if (lockTs && lockTs > Date.now()) {
        setLockUntilState(lockTs);
      } else {
        if (lockTs) await clearLock();
        setLockUntilState(null);
      }

      // Load or generate today's task
      const todayKey = getTodayKey();
      let task = await getDailyTask(todayKey);

      if (!task) {
        // No task yet today — generate fresh
        task = generateTask();
        await saveDailyTask(todayKey, task);
      } else if (!task.durationMinutes && task.status === "PENDING") {
        // Old task without durationMinutes (pre-migration) — regenerate so timer is correct
        task = generateTask();
        await saveDailyTask(todayKey, task);
      } else if (task.status === "ACTIVE" && task.acceptedAt && task.durationMinutes) {
        // Always recalculate the deadline from acceptedAt + durationMinutes
        // This fixes tasks that were accepted before the timer fix was deployed (old 24h deadline)
        const correctDeadline = task.acceptedAt + task.durationMinutes * 60 * 1000;
        if (task.deadline !== correctDeadline) {
          task.deadline = correctDeadline;
          await saveDailyTask(todayKey, task);
        }
        // Now check if the corrected deadline has already passed
        if (task.deadline < Date.now()) {
          task.status = "FAILED";
          await saveDailyTask(todayKey, task);
        }
      } else if (task.status === "ACTIVE" && task.deadline < Date.now()) {
        // Task expired while active (no acceptedAt/durationMinutes — fallback)
        task.status = "FAILED";
        await saveDailyTask(todayKey, task);
      }

      setTodayTask(task);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    initialize();
  }, [initialize]);

  // ─── AppState listener - extend lock when going to background ─────────────
  useEffect(() => {
    const subscription = AppState.addEventListener("change", async (nextState) => {
      const prevState = appStateRef.current;
      appStateRef.current = nextState;

      // App went to background while locked - extend by 10 minutes
      if (
        prevState === "active" &&
        (nextState === "background" || nextState === "inactive")
      ) {
        const currentLock = await getLockUntil();
        if (currentLock && currentLock > Date.now()) {
          const extended = currentLock + LOCK_EXTENSION_MS;
          await setLockUntil(extended);
          setLockUntilState(extended);
          lockBackgroundRef.current = extended;
        }
      }
    });

    return () => subscription.remove();
  }, []);

  // ─── Trigger lock mode ────────────────────────────────────────────────────
  const triggerLock = useCallback(async () => {
    const until = Date.now() + LOCK_DURATION_MS;
    await setLockUntil(until);
    setLockUntilState(until);
  }, []);

  // ─── Accept task ──────────────────────────────────────────────────────────
  // Deadline is recalculated from accept time + task's actual duration,
  // not the original 24h accept window.
  const acceptTask = useCallback(async () => {
    if (!todayTask) return;
    const now = Date.now();
    const durationMs = (todayTask.durationMinutes ?? 60) * 60 * 1000;
    const updated: DailyTask = {
      ...todayTask,
      status: "ACTIVE",
      acceptedAt: now,
      deadline: now + durationMs, // Real countdown based on task duration
    };
    setTodayTask(updated);
    await saveDailyTask(getTodayKey(), updated);
  }, [todayTask]);

  // ─── Reject task (triggers lock) ─────────────────────────────────────────
  const rejectTask = useCallback(async () => {
    if (!todayTask) return;
    const updated: DailyTask = { ...todayTask, status: "FAILED" };
    setTodayTask(updated);
    await saveDailyTask(getTodayKey(), updated);
    await triggerLock();

    // Deduct XP and reset streak
    if (profile) {
      const updatedProfile: UserProfile = {
        ...profile,
        totalXP: Math.max(0, profile.totalXP - XP_DEDUCTION),
        currentStreak: 0,
        tasksFailed: profile.tasksFailed + 1,
        lastTaskDate: getTodayKey(),
      };
      setProfile(updatedProfile);
      await saveUserProfile(updatedProfile);
    }
  }, [todayTask, profile, triggerLock]);

  // ─── Complete task (award XP and streak) ─────────────────────────────────
  const completeTask = useCallback(async () => {
    if (!todayTask || !profile) return;
    const updated: DailyTask = {
      ...todayTask,
      status: "COMPLETED",
      completedAt: Date.now(),
    };
    setTodayTask(updated);
    await saveDailyTask(getTodayKey(), updated);

    const newStreak = profile.currentStreak + 1;
    const updatedProfile: UserProfile = {
      ...profile,
      totalXP: profile.totalXP + todayTask.xpReward,
      currentStreak: newStreak,
      longestStreak: Math.max(profile.longestStreak, newStreak),
      tasksCompleted: profile.tasksCompleted + 1,
      lastTaskDate: getTodayKey(),
    };
    setProfile(updatedProfile);
    await saveUserProfile(updatedProfile);
  }, [todayTask, profile]);

  // ─── Fail task (deadline expired while active) ────────────────────────────
  const failTask = useCallback(async () => {
    if (!todayTask) return;
    const updated: DailyTask = { ...todayTask, status: "FAILED" };
    setTodayTask(updated);
    await saveDailyTask(getTodayKey(), updated);
    await triggerLock();

    if (profile) {
      const updatedProfile: UserProfile = {
        ...profile,
        totalXP: Math.max(0, profile.totalXP - XP_DEDUCTION),
        currentStreak: 0,
        tasksFailed: profile.tasksFailed + 1,
        lastTaskDate: getTodayKey(),
      };
      setProfile(updatedProfile);
      await saveUserProfile(updatedProfile);
    }
  }, [todayTask, profile, triggerLock]);

  // ─── Unlock (when lock expires) ──────────────────────────────────────────
  const unlockApp = useCallback(async () => {
    await clearLock();
    setLockUntilState(null);
  }, []);

  // ─── Refresh profile from storage ────────────────────────────────────────
  const refreshProfile = useCallback(async () => {
    const p = await getUserProfile();
    setProfile(p);
  }, []);

  const value = useMemo(
    () => ({
      profile,
      todayTask,
      lockUntil,
      isLocked,
      isLoading,
      acceptTask,
      rejectTask,
      completeTask,
      failTask,
      unlockApp,
      refreshProfile,
    }),
    [
      profile, todayTask, lockUntil, isLocked, isLoading,
      acceptTask, rejectTask, completeTask, failTask, unlockApp, refreshProfile,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
