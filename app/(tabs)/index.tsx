// HomeScreen - Ordered daily mission queue for Celestial Order
import React, { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  Modal,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withRepeat,
  withSequence,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import colors from "@/constants/colors";
import { useApp } from "@/context/AppContext";
import { TaskCard } from "@/components/TaskCard";
import { CountdownTimer } from "@/components/CountdownTimer";
import { XPBar } from "@/components/XPBar";
import { formatDuration } from "@/utils/taskGenerator";
import type { DailyTask, TaskCategory } from "@/utils/taskGenerator";

const CATEGORY_ICONS: Record<TaskCategory, keyof typeof Ionicons.glyphMap> = {
  Study: "book-outline",
  Exercise: "fitness-outline",
  "Personal Growth": "leaf-outline",
  Productivity: "flash-outline",
};

// ─── Success overlay ──────────────────────────────────────────────────────────
function SuccessOverlay({ visible, onDone, xp }: { visible: boolean; onDone: () => void; xp: number }) {
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.5);

  useEffect(() => {
    if (visible) {
      opacity.value = withTiming(1, { duration: 300 });
      scale.value = withSpring(1, { damping: 12, stiffness: 200 });
      const t = setTimeout(onDone, 2200);
      return () => clearTimeout(t);
    } else {
      opacity.value = withTiming(0, { duration: 300 });
    }
  }, [visible]);

  const overlayStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  if (!visible) return null;

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.successOverlay, overlayStyle]}>
      <Animated.View style={iconStyle}>
        <Ionicons name="checkmark-circle" size={80} color={colors.success} />
      </Animated.View>
      <Text style={styles.successTitle}>Mission Complete!</Text>
      <Text style={styles.successXP}>+{xp} XP</Text>
    </Animated.View>
  );
}

// ─── Reject confirmation modal ────────────────────────────────────────────────
function RejectConfirmModal({
  visible,
  onCancel,
  onConfirm,
}: {
  visible: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.9);

  useEffect(() => {
    if (visible) {
      opacity.value = withTiming(1, { duration: 200 });
      scale.value = withSpring(1, { damping: 16, stiffness: 200 });
    } else {
      opacity.value = withTiming(0, { duration: 150 });
      scale.value = withTiming(0.9, { duration: 150 });
    }
  }, [visible]);

  const overlayStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const boxStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Modal transparent visible={visible} animationType="none" onRequestClose={onCancel}>
      <Animated.View style={[styles.modalBackdrop, overlayStyle]}>
        <Animated.View style={[styles.modalBox, boxStyle]}>
          <View style={styles.modalIconWrap}>
            <Ionicons name="warning" size={36} color={colors.danger} />
          </View>
          <Text style={styles.modalTitle}>Reject Mission?</Text>
          <Text style={styles.modalBody}>
            Rejecting activates Lock Mode for 2 hours, deducts 20 XP, and resets your streak.
          </Text>
          <View style={styles.modalActions}>
            <Pressable
              style={({ pressed }) => [styles.modalCancelBtn, { opacity: pressed ? 0.7 : 1 }]}
              onPress={onCancel}
            >
              <Text style={styles.modalCancelText}>Cancel</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.modalConfirmBtn, { opacity: pressed ? 0.7 : 1 }]}
              onPress={onConfirm}
            >
              <Text style={styles.modalConfirmText}>Reject</Text>
            </Pressable>
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

// ─── Queue progress dots ──────────────────────────────────────────────────────
function QueueDots({
  tasks,
  currentIndex,
}: {
  tasks: DailyTask[];
  currentIndex: number;
}) {
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(withTiming(1.3, { duration: 700 }), withTiming(1, { duration: 700 })),
      -1,
      false
    );
  }, []);
  const pulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));

  return (
    <View style={styles.dotsRow}>
      {tasks.map((task, i) => {
        const col = colors.categories[task.category];
        const isDone = task.status === "COMPLETED";
        const isActive = i === currentIndex && (task.status === "ACTIVE" || task.status === "PENDING");
        const isFailed = task.status === "FAILED";
        const isLocked = i > currentIndex && task.status === "PENDING";

        return (
          <View key={task.id} style={styles.dotWrapper}>
            {isActive ? (
              <Animated.View style={[styles.dot, styles.dotActive, { backgroundColor: col }, pulseStyle]} />
            ) : isDone ? (
              <View style={[styles.dot, { backgroundColor: col }]}>
                <Ionicons name="checkmark" size={10} color="#000" />
              </View>
            ) : isFailed ? (
              <View style={[styles.dot, { backgroundColor: colors.danger + "80" }]}>
                <Ionicons name="close" size={10} color={colors.danger} />
              </View>
            ) : (
              <View style={[styles.dot, styles.dotEmpty, { borderColor: isLocked ? col + "30" : col + "60" }]} />
            )}
            <Text style={[styles.dotLabel, { color: isDone ? col : isActive ? col : colors.textMuted }]}>
              {task.category.split(" ")[0]}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

// ─── Upcoming task mini-card ──────────────────────────────────────────────────
function UpcomingCard({ task, position }: { task: DailyTask; position: number }) {
  const col = colors.categories[task.category];
  const icon = CATEGORY_ICONS[task.category];
  return (
    <View style={[styles.upcomingCard, { borderColor: col + "20" }]}>
      <View style={[styles.upcomingIcon, { backgroundColor: colors.categoryGlow[task.category] }]}>
        <Ionicons name={icon} size={16} color={col} />
      </View>
      <View style={styles.upcomingInfo}>
        <Text style={styles.upcomingOrder}>Mission {position}</Text>
        <Text style={styles.upcomingTitle} numberOfLines={1}>{task.title}</Text>
      </View>
      <View style={styles.upcomingRight}>
        <Text style={[styles.upcomingXP, { color: col }]}>+{task.xpReward} XP</Text>
        <Text style={styles.upcomingDuration}>{formatDuration(task.durationMinutes)}</Text>
      </View>
      <Ionicons name="lock-closed-outline" size={14} color={colors.textMuted} />
    </View>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────
export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const {
    profile,
    todayTasks,
    currentTaskIndex,
    currentTask,
    isAllDone,
    isLocked,
    acceptTask,
    rejectTask,
    completeTask,
    failTask,
  } = useApp();

  const [showSuccess, setShowSuccess] = useState(false);
  const [lastXP, setLastXP] = useState(0);
  const [showRejectModal, setShowRejectModal] = useState(false);

  useEffect(() => {
    if (isLocked) router.replace("/lock");
  }, [isLocked]);

  const handleAccept = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await acceptTask();
  }, [acceptTask]);

  const handleReject = useCallback(() => setShowRejectModal(true), []);

  const handleRejectConfirm = useCallback(async () => {
    setShowRejectModal(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    await rejectTask();
  }, [rejectTask]);

  const handleComplete = useCallback(async () => {
    if (!currentTask) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setLastXP(currentTask.xpReward);
    await completeTask();
    setShowSuccess(true);
  }, [completeTask, currentTask]);

  const handleExpire = useCallback(async () => {
    await failTask();
  }, [failTask]);

  if (!profile || todayTasks.length === 0) {
    return (
      <View style={[styles.container, styles.center]}>
        <Ionicons name="hourglass-outline" size={40} color={colors.textMuted} />
        <Text style={styles.loadingText}>Preparing your order...</Text>
      </View>
    );
  }

  const isActive = currentTask?.status === "ACTIVE";
  const isPending = currentTask?.status === "PENDING";
  const isFailed = currentTask?.status === "FAILED";
  const categoryColor = currentTask ? colors.categories[currentTask.category] : colors.accent;

  // Tasks after currentIndex that are still PENDING (upcoming)
  const upcomingTasks = todayTasks
    .slice(currentTaskIndex + 1)
    .filter((t) => t.status === "PENDING");

  const completedCount = todayTasks.filter((t) => t.status === "COMPLETED").length;
  const totalTasks = todayTasks.length;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 110 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Good {getTimeOfDay()},</Text>
            <Text style={styles.name}>{profile.name}</Text>
          </View>
          <View style={styles.streakBadge}>
            <Ionicons name="flame" size={16} color="#FF7A00" />
            <Text style={styles.streakText}>{profile.currentStreak}</Text>
          </View>
        </View>

        {/* XP Bar */}
        <View style={styles.xpSection}>
          <XPBar totalXP={profile.totalXP} compact />
        </View>

        {/* Section heading + progress */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Daily Order</Text>
            <Text style={styles.dateText}>{formatDate()}</Text>
          </View>
          <View style={styles.progressPill}>
            <Text style={styles.progressText}>{completedCount}/{totalTasks}</Text>
            <Text style={styles.progressLabel}> done</Text>
          </View>
        </View>

        {/* Queue progress dots */}
        <View style={styles.dotsContainer}>
          <QueueDots tasks={todayTasks} currentIndex={currentTaskIndex} />
        </View>

        {/* ── All done state ── */}
        {isAllDone && (
          <View style={[styles.resultCard, { borderColor: colors.success + "44" }]}>
            <Ionicons name="trophy" size={56} color={colors.warning} />
            <Text style={styles.resultTitle}>Order Complete!</Text>
            <Text style={styles.resultDesc}>
              All 4 missions conquered. Your streak grows. Come back tomorrow.
            </Text>
            <View style={styles.xpEarned}>
              <Ionicons name="star" size={16} color={colors.warning} />
              <Text style={styles.xpEarnedText}>
                {todayTasks.reduce((sum, t) => sum + (t.status === "COMPLETED" ? t.xpReward : 0), 0)} XP earned today
              </Text>
            </View>
          </View>
        )}

        {/* ── Failed / locked out ── */}
        {!isAllDone && isFailed && !isLocked && (
          <View style={[styles.resultCard, { borderColor: colors.danger + "44" }]}>
            <Ionicons name="close-circle" size={56} color={colors.danger} />
            <Text style={[styles.resultTitle, { color: colors.danger }]}>Mission Failed</Text>
            <Text style={styles.resultDesc}>
              −20 XP deducted. Streak reset. New missions unlock tomorrow.
            </Text>
          </View>
        )}

        {/* ── PENDING: show task card ── */}
        {!isAllDone && isPending && currentTask && (
          <>
            <View style={styles.missionLabel}>
              <Text style={styles.missionLabelText}>
                Mission {currentTaskIndex + 1} of {totalTasks}
              </Text>
            </View>
            <TaskCard
              task={currentTask}
              onAccept={handleAccept}
              onReject={handleReject}
            />
          </>
        )}

        {/* ── ACTIVE: timer + complete ── */}
        {!isAllDone && isActive && currentTask && (
          <>
            <View style={styles.missionLabel}>
              <Text style={styles.missionLabelText}>
                Mission {currentTaskIndex + 1} of {totalTasks}
              </Text>
            </View>
            <View style={[styles.activeCard, { borderColor: categoryColor + "44" }]}>
              <View style={styles.activeHeader}>
                <View style={[styles.activeBadge, { backgroundColor: colors.successGlow }]}>
                  <Ionicons name="radio-button-on" size={10} color={colors.success} />
                  <Text style={[styles.activeBadgeText, { color: colors.success }]}>ACTIVE</Text>
                </View>
                <View style={[styles.durationBadge, { backgroundColor: colors.categoryGlow[currentTask.category] }]}>
                  <Ionicons name="time-outline" size={12} color={categoryColor} />
                  <Text style={[styles.durationBadgeText, { color: categoryColor }]}>
                    {formatDuration(currentTask.durationMinutes ?? 60)}
                  </Text>
                </View>
              </View>

              <Text style={styles.activeTitle}>{currentTask.title}</Text>
              <Text style={styles.activeDesc}>{currentTask.description}</Text>

              <View style={styles.timerContainer}>
                <CountdownTimer
                  deadline={currentTask.deadline}
                  accentColor={categoryColor}
                  label="Time Remaining"
                  onExpire={handleExpire}
                />
              </View>

              {/* XP preview */}
              <View style={styles.xpPreview}>
                <Ionicons name="star-outline" size={14} color={colors.warning} />
                <Text style={styles.xpPreviewText}>Complete to earn {currentTask.xpReward} XP</Text>
              </View>

              <Pressable
                style={({ pressed }) => [
                  styles.completeBtn,
                  { backgroundColor: colors.success, opacity: pressed ? 0.85 : 1 },
                ]}
                onPress={handleComplete}
              >
                <Ionicons name="checkmark-done" size={22} color="#000" />
                <Text style={styles.completeBtnText}>Mark Complete</Text>
              </Pressable>
            </View>
          </>
        )}

        {/* ── Upcoming missions ── */}
        {!isAllDone && upcomingTasks.length > 0 && (
          <View style={styles.upcomingSection}>
            <Text style={styles.upcomingSectionTitle}>Up Next</Text>
            {upcomingTasks.map((task, i) => (
              <UpcomingCard
                key={task.id}
                task={task}
                position={currentTaskIndex + 2 + i}
              />
            ))}
          </View>
        )}
      </ScrollView>

      <RejectConfirmModal
        visible={showRejectModal}
        onCancel={() => setShowRejectModal(false)}
        onConfirm={handleRejectConfirm}
      />

      <SuccessOverlay
        visible={showSuccess}
        onDone={() => setShowSuccess(false)}
        xp={lastXP}
      />
    </View>
  );
}

function getTimeOfDay(): string {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}

function formatDate(): string {
  return new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  center: { justifyContent: "center", alignItems: "center", gap: 12 },
  scrollContent: {
    paddingTop: 16,
    gap: 20,
    ...(Platform.OS === "web" ? { paddingTop: 67 + 16 } as any : {}),
  },

  // Header
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  greeting: { fontSize: 13, fontFamily: "Poppins_400Regular", color: colors.textMuted },
  name: { fontSize: 26, fontFamily: "Poppins_700Bold", color: colors.text },
  streakBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,122,0,0.15)",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255,122,0,0.3)",
  },
  streakText: { fontSize: 18, fontFamily: "Poppins_700Bold", color: "#FF7A00" },

  // XP
  xpSection: { paddingHorizontal: 24 },

  // Section header
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    paddingHorizontal: 24,
  },
  sectionTitle: { fontSize: 18, fontFamily: "Poppins_700Bold", color: colors.text },
  dateText: { fontSize: 12, fontFamily: "Poppins_400Regular", color: colors.textMuted },
  progressPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  progressText: { fontSize: 14, fontFamily: "Poppins_700Bold", color: colors.accent },
  progressLabel: { fontSize: 12, fontFamily: "Poppins_400Regular", color: colors.textMuted },

  // Queue dots
  dotsContainer: {
    paddingHorizontal: 24,
    backgroundColor: colors.card,
    marginHorizontal: 20,
    borderRadius: 20,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  dotsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
  },
  dotWrapper: { alignItems: "center", gap: 6 },
  dot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  dotActive: { shadowColor: "#fff", shadowOpacity: 0.4, shadowRadius: 8, elevation: 4 },
  dotEmpty: { backgroundColor: "transparent", borderWidth: 2 },
  dotLabel: { fontSize: 10, fontFamily: "Poppins_600SemiBold" },

  // Mission label
  missionLabel: { paddingHorizontal: 24 },
  missionLabelText: {
    fontSize: 12,
    fontFamily: "Poppins_600SemiBold",
    color: colors.textMuted,
    textTransform: "uppercase",
    letterSpacing: 1,
  },

  // Active card
  activeCard: {
    marginHorizontal: 20,
    backgroundColor: colors.card,
    borderRadius: 24,
    padding: 24,
    gap: 14,
    borderWidth: 1,
  },
  activeHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  activeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },
  activeBadgeText: { fontSize: 11, fontFamily: "Poppins_700Bold", letterSpacing: 1.5 },
  durationBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  durationBadgeText: { fontSize: 12, fontFamily: "Poppins_600SemiBold" },
  activeTitle: { fontSize: 22, fontFamily: "Poppins_700Bold", color: colors.text },
  activeDesc: {
    fontSize: 14,
    fontFamily: "Poppins_400Regular",
    color: colors.textSecondary,
    lineHeight: 22,
  },
  timerContainer: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
  },
  xpPreview: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    justifyContent: "center",
  },
  xpPreviewText: { fontSize: 13, fontFamily: "Poppins_400Regular", color: colors.textMuted },
  completeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderRadius: 16,
    paddingVertical: 16,
  },
  completeBtnText: { fontSize: 16, fontFamily: "Poppins_700Bold", color: "#000" },

  // Upcoming
  upcomingSection: { paddingHorizontal: 20, gap: 10 },
  upcomingSectionTitle: {
    fontSize: 15,
    fontFamily: "Poppins_700Bold",
    color: colors.textSecondary,
    paddingLeft: 4,
  },
  upcomingCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    opacity: 0.6,
  },
  upcomingIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  upcomingInfo: { flex: 1, gap: 2 },
  upcomingOrder: { fontSize: 10, fontFamily: "Poppins_600SemiBold", color: colors.textMuted, textTransform: "uppercase" },
  upcomingTitle: { fontSize: 14, fontFamily: "Poppins_600SemiBold", color: colors.text },
  upcomingRight: { alignItems: "flex-end", gap: 2 },
  upcomingXP: { fontSize: 13, fontFamily: "Poppins_700Bold" },
  upcomingDuration: { fontSize: 11, fontFamily: "Poppins_400Regular", color: colors.textMuted },

  // Result cards
  resultCard: {
    marginHorizontal: 20,
    backgroundColor: colors.card,
    borderRadius: 24,
    padding: 32,
    gap: 12,
    alignItems: "center",
    borderWidth: 1,
  },
  resultTitle: { fontSize: 22, fontFamily: "Poppins_700Bold", color: colors.text, textAlign: "center" },
  resultDesc: {
    fontSize: 14,
    fontFamily: "Poppins_400Regular",
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 22,
  },
  xpEarned: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255,184,0,0.15)",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  xpEarnedText: { fontSize: 15, fontFamily: "Poppins_700Bold", color: colors.warning },

  // Loading
  loadingText: { fontSize: 15, fontFamily: "Poppins_400Regular", color: colors.textMuted },

  // Success overlay
  successOverlay: {
    backgroundColor: "rgba(0,0,0,0.92)",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    zIndex: 100,
  },
  successTitle: { fontSize: 26, fontFamily: "Poppins_700Bold", color: colors.success },
  successXP: { fontSize: 22, fontFamily: "Poppins_700Bold", color: colors.warning },

  // Reject modal
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.75)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  modalBox: {
    backgroundColor: colors.card,
    borderRadius: 24,
    padding: 28,
    width: "100%",
    maxWidth: 360,
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: colors.danger + "40",
  },
  modalIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.dangerGlow,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  modalTitle: { fontSize: 20, fontFamily: "Poppins_700Bold", color: colors.text, textAlign: "center" },
  modalBody: {
    fontSize: 14,
    fontFamily: "Poppins_400Regular",
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 8,
  },
  modalActions: { flexDirection: "row", gap: 12, width: "100%" },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: colors.surface,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  modalCancelText: { fontSize: 15, fontFamily: "Poppins_600SemiBold", color: colors.textSecondary },
  modalConfirmBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: colors.danger,
    alignItems: "center",
  },
  modalConfirmText: { fontSize: 15, fontFamily: "Poppins_700Bold", color: "#fff" },
});
