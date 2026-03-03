// HomeScreen - Daily task display with accept/reject, countdown timer, and completion state
import React, { useCallback, useEffect, useRef, useState } from "react";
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
import { calculateLevel } from "@/utils/levelCalculator";

// ─── Success overlay (pure JS timer, no runOnJS in animation) ─────────────────
function SuccessOverlay({ visible, onDone }: { visible: boolean; onDone: () => void }) {
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.5);

  useEffect(() => {
    if (visible) {
      opacity.value = withTiming(1, { duration: 300 });
      scale.value = withSpring(1, { damping: 12, stiffness: 200 });
      const t = setTimeout(onDone, 2400);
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
      <Text style={styles.successSub}>XP Rewarded</Text>
    </Animated.View>
  );
}

// ─── Reject confirmation modal (cross-platform, no Alert.alert) ────────────────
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
            Rejecting activates Lock Mode for 2 hours and deducts 20 XP. Your streak will reset.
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

// ─── Main screen ─────────────────────────────────────────────────────────────
export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { profile, todayTask, isLocked, acceptTask, rejectTask, completeTask, failTask } = useApp();
  const [showSuccess, setShowSuccess] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);

  // Redirect to lock screen if locked
  useEffect(() => {
    if (isLocked) {
      router.replace("/lock");
    }
  }, [isLocked]);

  const handleAccept = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await acceptTask();
  }, [acceptTask]);

  // Open the custom reject confirmation modal
  const handleReject = useCallback(() => {
    setShowRejectModal(true);
  }, []);

  const handleRejectConfirm = useCallback(async () => {
    setShowRejectModal(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    await rejectTask();
  }, [rejectTask]);

  const handleComplete = useCallback(async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await completeTask();
    setShowSuccess(true);
  }, [completeTask]);

  const handleExpire = useCallback(async () => {
    await failTask();
  }, [failTask]);

  if (!todayTask || !profile) {
    return (
      <View style={[styles.container, styles.center]}>
        <Ionicons name="hourglass-outline" size={40} color={colors.textMuted} />
        <Text style={styles.loadingText}>Loading your mission...</Text>
      </View>
    );
  }

  const isActive = todayTask.status === "ACTIVE";
  const isCompleted = todayTask.status === "COMPLETED";
  const isFailed = todayTask.status === "FAILED";
  const isPending = todayTask.status === "PENDING";
  const categoryColor = colors.categories[todayTask.category];

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 100 },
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

        {/* Section label */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Today's Mission</Text>
          <Text style={styles.dateText}>{formatDate()}</Text>
        </View>

        {/* PENDING: task card with accept/reject */}
        {isPending && (
          <TaskCard
            task={todayTask}
            onAccept={handleAccept}
            onReject={handleReject}
          />
        )}

        {/* ACTIVE: timer + complete button */}
        {isActive && (
          <View style={[styles.activeCard, { borderColor: categoryColor + "44" }]}>
            <View style={styles.activeHeader}>
              <View style={[styles.activeBadge, { backgroundColor: colors.successGlow }]}>
                <Ionicons name="radio-button-on" size={10} color={colors.success} />
                <Text style={[styles.activeBadgeText, { color: colors.success }]}>ACTIVE</Text>
              </View>
              <View style={[styles.durationBadge, { backgroundColor: colors.categoryGlow[todayTask.category] }]}>
                <Ionicons name="time-outline" size={12} color={categoryColor} />
                <Text style={[styles.durationBadgeText, { color: categoryColor }]}>
                  {formatDuration(todayTask.durationMinutes ?? 60)}
                </Text>
              </View>
            </View>

            <Text style={styles.activeTitle}>{todayTask.title}</Text>
            <Text style={styles.activeDesc}>{todayTask.description}</Text>

            <View style={styles.timerContainer}>
              <CountdownTimer
                deadline={todayTask.deadline}
                accentColor={categoryColor}
                label="Time Remaining"
                onExpire={handleExpire}
              />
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
        )}

        {/* COMPLETED */}
        {isCompleted && (
          <View style={[styles.resultCard, { borderColor: colors.success + "44" }]}>
            <Ionicons name="checkmark-circle" size={56} color={colors.success} />
            <Text style={styles.resultTitle}>Mission Accomplished</Text>
            <Text style={styles.resultDesc}>
              +{todayTask.xpReward} XP earned. Streak maintained. Come back tomorrow.
            </Text>
            <View style={styles.xpEarned}>
              <Ionicons name="star" size={16} color={colors.warning} />
              <Text style={styles.xpEarnedText}>+{todayTask.xpReward} XP</Text>
            </View>
          </View>
        )}

        {/* FAILED */}
        {isFailed && (
          <View style={[styles.resultCard, { borderColor: colors.danger + "44" }]}>
            <Ionicons name="close-circle" size={56} color={colors.danger} />
            <Text style={[styles.resultTitle, { color: colors.danger }]}>Mission Failed</Text>
            <Text style={styles.resultDesc}>
              -20 XP deducted. Streak reset. The lock has been activated.
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Reject confirmation modal */}
      <RejectConfirmModal
        visible={showRejectModal}
        onCancel={() => setShowRejectModal(false)}
        onConfirm={handleRejectConfirm}
      />

      {/* Success overlay */}
      <SuccessOverlay visible={showSuccess} onDone={() => setShowSuccess(false)} />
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
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  center: {
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  scrollContent: {
    paddingTop: 16,
    gap: 20,
    ...(Platform.OS === "web" ? { paddingTop: 67 + 16 } : {}),
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  greeting: {
    fontSize: 14,
    fontFamily: "Poppins_400Regular",
    color: colors.textMuted,
  },
  name: {
    fontSize: 26,
    fontFamily: "Poppins_700Bold",
    color: colors.text,
  },
  streakBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(255, 122, 0, 0.15)",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255, 122, 0, 0.3)",
  },
  streakText: {
    fontSize: 18,
    fontFamily: "Poppins_700Bold",
    color: "#FF7A00",
  },
  xpSection: {
    paddingHorizontal: 24,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: "Poppins_700Bold",
    color: colors.text,
  },
  dateText: {
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
    color: colors.textMuted,
  },
  loadingText: {
    fontSize: 15,
    fontFamily: "Poppins_400Regular",
    color: colors.textMuted,
  },
  // Active card
  activeCard: {
    marginHorizontal: 20,
    backgroundColor: colors.card,
    borderRadius: 24,
    padding: 24,
    gap: 16,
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
  activeBadgeText: {
    fontSize: 11,
    fontFamily: "Poppins_700Bold",
    letterSpacing: 1.5,
  },
  durationBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  durationBadgeText: {
    fontSize: 12,
    fontFamily: "Poppins_600SemiBold",
  },
  activeTitle: {
    fontSize: 22,
    fontFamily: "Poppins_700Bold",
    color: colors.text,
  },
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
  completeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderRadius: 16,
    paddingVertical: 16,
  },
  completeBtnText: {
    fontSize: 16,
    fontFamily: "Poppins_700Bold",
    color: "#000",
  },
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
  resultTitle: {
    fontSize: 22,
    fontFamily: "Poppins_700Bold",
    color: colors.text,
    textAlign: "center",
  },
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
    backgroundColor: "rgba(255, 184, 0, 0.15)",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  xpEarnedText: {
    fontSize: 16,
    fontFamily: "Poppins_700Bold",
    color: colors.warning,
  },
  // Success overlay
  successOverlay: {
    backgroundColor: "rgba(0, 0, 0, 0.92)",
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    zIndex: 100,
  },
  successTitle: {
    fontSize: 28,
    fontFamily: "Poppins_700Bold",
    color: colors.success,
  },
  successSub: {
    fontSize: 16,
    fontFamily: "Poppins_400Regular",
    color: colors.textSecondary,
  },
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
  modalTitle: {
    fontSize: 20,
    fontFamily: "Poppins_700Bold",
    color: colors.text,
    textAlign: "center",
  },
  modalBody: {
    fontSize: 14,
    fontFamily: "Poppins_400Regular",
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 8,
  },
  modalActions: {
    flexDirection: "row",
    gap: 12,
    width: "100%",
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: colors.surface,
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  modalCancelText: {
    fontSize: 15,
    fontFamily: "Poppins_600SemiBold",
    color: colors.textSecondary,
  },
  modalConfirmBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: colors.danger,
    alignItems: "center",
  },
  modalConfirmText: {
    fontSize: 15,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
});
