// AppContext.tsx - Central state for Celestial Order
// Manages: user profile, daily mission queue, XP, streaks, and lock mode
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
  getDailyQueue,
  saveDailyQueue,
  getLockUntil,
  setLockUntil,
  clearLock,
  type UserProfile,
} from "@/utils/storage";
import {
  generateDailyQueue,
  getTodayKey,
  type DailyTask,
  type DailyQueue,
  type TaskStatus,
} from "@/utils/taskGenerator";
import { XP_DEDUCTION } from "@/utils/levelCalculator";

const LOCK_DURATION_MS = 2 * 60 * 60 * 1000;
const LOCK_EXTENSION_MS = 10 * 60 * 1000;

interface AppContextValue {
  profile: UserProfile | null;
  todayTasks: DailyTask[];
  currentTaskIndex: number;
  currentTask: DailyTask | null;
  isAllDone: boolean;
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
  const [todayTasks, setTodayTasks] = useState<DailyTask[]>([]);
  const [currentTaskIndex, setCurrentTaskIndex] = useState(0);
  const [lockUntil, setLockUntilState] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);

  const isLocked = lockUntil !== null && lockUntil > Date.now();

  // Current task in the queue
  const currentTask: DailyTask | null = todayTasks[currentTaskIndex] ?? null;

  // All 4 missions completed
  const isAllDone =
    todayTasks.length > 0 &&
    todayTasks.every((t) => t.status === "COMPLETED");

  // ─── Initialize ────────────────────────────────────────────────────────────
  const initialize = useCallback(async () => {
    setIsLoading(true);
    try {
      const [userProfile, lockTs] = await Promise.all([
        getUserProfile(),
        getLockUntil(),
      ]);

      setProfile(userProfile);

      if (lockTs && lockTs > Date.now()) {
        setLockUntilState(lockTs);
      } else {
        if (lockTs) await clearLock();
        setLockUntilState(null);
      }

      const todayKey = getTodayKey();
      let queue = await getDailyQueue(todayKey);

      if (!queue) {
        // Fresh day — generate the ordered queue
        queue = generateDailyQueue();
        await saveDailyQueue(todayKey, queue);
      } else {
        // Migrate: fix deadline for the current active task
        const tasks = [...queue.tasks];
        const idx = queue.currentIndex;
        let modified = false;

        if (idx < tasks.length) {
          const task = tasks[idx];
          if (task.status === "ACTIVE" && task.acceptedAt && task.durationMinutes) {
            const correct = task.acceptedAt + task.durationMinutes * 60 * 1000;
            if (task.deadline !== correct) {
              tasks[idx] = { ...task, deadline: correct };
              modified = true;
            }
            if (tasks[idx].deadline < Date.now()) {
              tasks[idx] = { ...tasks[idx], status: "FAILED" as TaskStatus };
              modified = true;
            }
          } else if (
            task.status === "ACTIVE" &&
            task.deadline < Date.now()
          ) {
            tasks[idx] = { ...task, status: "FAILED" as TaskStatus };
            modified = true;
          }
        }

        if (modified) {
          queue = { tasks, currentIndex: queue.currentIndex };
          await saveDailyQueue(todayKey, queue);
        }
      }

      setTodayTasks(queue.tasks);
      setCurrentTaskIndex(queue.currentIndex);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    initialize();
  }, [initialize]);

  // ─── AppState listener ────────────────────────────────────────────────────
  useEffect(() => {
    const subscription = AppState.addEventListener("change", async (next) => {
      const prev = appStateRef.current;
      appStateRef.current = next;
      if (prev === "active" && (next === "background" || next === "inactive")) {
        const current = await getLockUntil();
        if (current && current > Date.now()) {
          const extended = current + LOCK_EXTENSION_MS;
          await setLockUntil(extended);
          setLockUntilState(extended);
        }
      }
    });
    return () => subscription.remove();
  }, []);

  // ─── Helpers ──────────────────────────────────────────────────────────────
  const triggerLock = useCallback(async () => {
    const until = Date.now() + LOCK_DURATION_MS;
    await setLockUntil(until);
    setLockUntilState(until);
  }, []);

  const persistQueue = useCallback(
    async (tasks: DailyTask[], index: number) => {
      setTodayTasks(tasks);
      setCurrentTaskIndex(index);
      await saveDailyQueue(getTodayKey(), { tasks, currentIndex: index });
    },
    []
  );

  // ─── Accept task ──────────────────────────────────────────────────────────
  const acceptTask = useCallback(async () => {
    if (!currentTask || currentTask.status !== "PENDING") return;
    const now = Date.now();
    const updated: DailyTask = {
      ...currentTask,
      status: "ACTIVE",
      acceptedAt: now,
      deadline: now + (currentTask.durationMinutes ?? 60) * 60 * 1000,
    };
    const newTasks = [...todayTasks];
    newTasks[currentTaskIndex] = updated;
    await persistQueue(newTasks, currentTaskIndex);
  }, [currentTask, currentTaskIndex, todayTasks, persistQueue]);

  // ─── Reject task ──────────────────────────────────────────────────────────
  const rejectTask = useCallback(async () => {
    if (!currentTask) return;
    const newTasks = [...todayTasks];
    newTasks[currentTaskIndex] = { ...currentTask, status: "FAILED" };
    await persistQueue(newTasks, currentTaskIndex);
    await triggerLock();

    if (profile) {
      const updated: UserProfile = {
        ...profile,
        totalXP: Math.max(0, profile.totalXP - XP_DEDUCTION),
        currentStreak: 0,
        tasksFailed: profile.tasksFailed + 1,
        lastTaskDate: getTodayKey(),
      };
      setProfile(updated);
      await saveUserProfile(updated);
    }
  }, [currentTask, currentTaskIndex, todayTasks, profile, persistQueue, triggerLock]);

  // ─── Complete task ────────────────────────────────────────────────────────
  // XP is awarded per task (durationMinutes * 0.5).
  // Streak only increments when the final mission is completed.
  const completeTask = useCallback(async () => {
    if (!currentTask || !profile) return;

    const newTasks = [...todayTasks];
    newTasks[currentTaskIndex] = {
      ...currentTask,
      status: "COMPLETED",
      completedAt: Date.now(),
    };

    const nextIndex = currentTaskIndex + 1;
    const isLast = nextIndex >= newTasks.length;
    const newIndex = isLast ? currentTaskIndex : nextIndex;

    await persistQueue(newTasks, newIndex);

    // XP for this task
    let updated: UserProfile = {
      ...profile,
      totalXP: profile.totalXP + currentTask.xpReward,
      tasksCompleted: profile.tasksCompleted + 1,
      lastTaskDate: getTodayKey(),
    };

    // Streak increments only on completing the last mission
    if (isLast) {
      const newStreak = profile.currentStreak + 1;
      updated = {
        ...updated,
        currentStreak: newStreak,
        longestStreak: Math.max(profile.longestStreak, newStreak),
      };
    }

    setProfile(updated);
    await saveUserProfile(updated);
  }, [currentTask, currentTaskIndex, todayTasks, profile, persistQueue]);

  // ─── Fail task (timer expired) ────────────────────────────────────────────
  const failTask = useCallback(async () => {
    if (!currentTask) return;
    const newTasks = [...todayTasks];
    newTasks[currentTaskIndex] = { ...currentTask, status: "FAILED" };
    await persistQueue(newTasks, currentTaskIndex);
    await triggerLock();

    if (profile) {
      const updated: UserProfile = {
        ...profile,
        totalXP: Math.max(0, profile.totalXP - XP_DEDUCTION),
        currentStreak: 0,
        tasksFailed: profile.tasksFailed + 1,
        lastTaskDate: getTodayKey(),
      };
      setProfile(updated);
      await saveUserProfile(updated);
    }
  }, [currentTask, currentTaskIndex, todayTasks, profile, persistQueue, triggerLock]);

  // ─── Unlock ───────────────────────────────────────────────────────────────
  const unlockApp = useCallback(async () => {
    await clearLock();
    setLockUntilState(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    setProfile(await getUserProfile());
  }, []);

  const value = useMemo(
    () => ({
      profile,
      todayTasks,
      currentTaskIndex,
      currentTask,
      isAllDone,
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
      profile, todayTasks, currentTaskIndex, currentTask, isAllDone,
      lockUntil, isLocked, isLoading,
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
