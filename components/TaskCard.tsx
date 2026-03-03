// TaskCard.tsx - Animated glassmorphism task card with Accept/Reject actions
import React, { useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
} from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
  withTiming,
  withDelay,
  withRepeat,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import colors from "@/constants/colors";
import type { DailyTask, TaskCategory } from "@/utils/taskGenerator";
import { formatDuration } from "@/utils/taskGenerator";

const CATEGORY_ICONS: Record<TaskCategory, keyof typeof Ionicons.glyphMap> = {
  Study: "book-outline",
  Exercise: "fitness-outline",
  "Personal Growth": "leaf-outline",
  Productivity: "flash-outline",
};

interface TaskCardProps {
  task: DailyTask;
  onAccept: () => void;
  onReject: () => void;
}

export function TaskCard({ task, onAccept, onReject }: TaskCardProps) {
  const categoryColor = colors.categories[task.category];
  const categoryGlow = colors.categoryGlow[task.category];
  const icon = CATEGORY_ICONS[task.category];
  const duration = formatDuration(task.durationMinutes ?? 60);

  // Card reveal animation
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(40);
  const cardScale = useSharedValue(0.92);

  // Accept button animations
  const acceptScale = useSharedValue(1);
  const glowOpacity = useSharedValue(0.4);

  // Reject button shake
  const rejectTranslateX = useSharedValue(0);

  useEffect(() => {
    // Card reveal
    opacity.value = withDelay(100, withTiming(1, { duration: 600 }));
    translateY.value = withDelay(100, withSpring(0, { damping: 16, stiffness: 120 }));
    cardScale.value = withDelay(100, withSpring(1, { damping: 16, stiffness: 120 }));

    // Pulsing glow on accept button
    glowOpacity.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 900 }),
        withTiming(0.4, { duration: 900 })
      ),
      -1,
      false
    );
  }, []);

  const cardStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }, { scale: cardScale.value }],
  }));

  const acceptBtnStyle = useAnimatedStyle(() => ({
    transform: [{ scale: acceptScale.value }],
  }));

  const acceptGlowStyle = useAnimatedStyle(() => ({
    opacity: glowOpacity.value,
  }));

  const rejectBtnStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: rejectTranslateX.value }],
  }));

  // ── Fix: call onAccept directly in JS — no runOnJS in worklet callback ──
  const handleAccept = () => {
    acceptScale.value = withSequence(
      withSpring(0.93),
      withSpring(1, { damping: 12 })
    );
    onAccept(); // Direct call — always fires regardless of animation state
  };

  // ── Fix: shake plays as visual feedback, onReject fires immediately ──
  const handleReject = () => {
    rejectTranslateX.value = withSequence(
      withTiming(-8, { duration: 55 }),
      withTiming(8, { duration: 55 }),
      withTiming(-6, { duration: 55 }),
      withTiming(6, { duration: 55 }),
      withTiming(-3, { duration: 55 }),
      withTiming(0, { duration: 55 })
    );
    onReject(); // Direct call — no animation callback dependency
  };

  return (
    <Animated.View style={[styles.card, cardStyle]}>
      {/* Header row: category + XP */}
      <View style={styles.headerRow}>
        <View style={[styles.categoryBadge, { backgroundColor: categoryGlow }]}>
          <Ionicons name={icon} size={14} color={categoryColor} />
          <Text style={[styles.categoryText, { color: categoryColor }]}>{task.category}</Text>
        </View>
        <View style={styles.xpBadge}>
          <Ionicons name="star" size={12} color={colors.warning} />
          <Text style={styles.xpText}>+{task.xpReward} XP</Text>
        </View>
      </View>

      {/* Task content */}
      <View style={styles.content}>
        <Text style={styles.title}>{task.title}</Text>
        <Text style={styles.description}>{task.description}</Text>
      </View>

      {/* Duration chip — shows how long the timer will be once accepted */}
      <View style={[styles.durationChip, { backgroundColor: categoryGlow, borderColor: categoryColor + "40" }]}>
        <Ionicons name="timer-outline" size={14} color={categoryColor} />
        <Text style={[styles.durationText, { color: categoryColor }]}>{duration}</Text>
        <Text style={[styles.durationSub, { color: categoryColor + "99" }]}>· starts on accept</Text>
      </View>

      {/* Divider */}
      <View style={[styles.divider, { backgroundColor: categoryColor + "33" }]} />

      {/* Action buttons */}
      <View style={styles.actions}>
        {/* Reject button */}
        <Animated.View style={[styles.rejectWrapper, rejectBtnStyle]}>
          <Pressable style={styles.rejectBtn} onPress={handleReject}>
            <Ionicons name="close" size={22} color={colors.danger} />
            <Text style={styles.rejectText}>Reject</Text>
          </Pressable>
        </Animated.View>

        {/* Accept button with pulse glow */}
        <Animated.View style={[styles.acceptWrapper, acceptBtnStyle]}>
          <Animated.View style={[styles.acceptGlow, acceptGlowStyle]} />
          <Pressable style={styles.acceptBtn} onPress={handleAccept}>
            <Ionicons name="checkmark-sharp" size={22} color="#000" />
            <Text style={styles.acceptText}>Accept</Text>
          </Pressable>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 24,
    padding: 24,
    marginHorizontal: 20,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    gap: 0,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  categoryBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  categoryText: {
    fontSize: 12,
    fontFamily: "Poppins_600SemiBold",
    letterSpacing: 0.5,
  },
  xpBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255, 184, 0, 0.15)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  xpText: {
    fontSize: 12,
    fontFamily: "Poppins_600SemiBold",
    color: colors.warning,
  },
  content: {
    gap: 10,
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontFamily: "Poppins_700Bold",
    color: colors.text,
    lineHeight: 30,
  },
  description: {
    fontSize: 14,
    fontFamily: "Poppins_400Regular",
    color: colors.textSecondary,
    lineHeight: 22,
  },
  durationChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 20,
  },
  durationText: {
    fontSize: 13,
    fontFamily: "Poppins_700Bold",
  },
  durationSub: {
    fontSize: 11,
    fontFamily: "Poppins_400Regular",
  },
  divider: {
    height: 1,
    marginBottom: 20,
  },
  actions: {
    flexDirection: "row",
    gap: 12,
  },
  acceptWrapper: {
    flex: 1,
    position: "relative",
  },
  acceptGlow: {
    position: "absolute",
    top: -6,
    left: -6,
    right: -6,
    bottom: -6,
    borderRadius: 20,
    backgroundColor: colors.accent,
    ...(Platform.OS !== "web" ? {
      shadowColor: colors.accent,
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0.8,
      shadowRadius: 12,
    } : {}),
  },
  acceptBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.accent,
    borderRadius: 14,
    paddingVertical: 14,
    gap: 8,
  },
  acceptText: {
    fontSize: 15,
    fontFamily: "Poppins_700Bold",
    color: "#000",
  },
  rejectWrapper: {
    flex: 1,
  },
  rejectBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.dangerGlow,
    borderRadius: 14,
    paddingVertical: 14,
    gap: 8,
    borderWidth: 1,
    borderColor: colors.danger + "44",
  },
  rejectText: {
    fontSize: 15,
    fontFamily: "Poppins_600SemiBold",
    color: colors.danger,
  },
});
