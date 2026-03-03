// CountdownTimer.tsx - Animated countdown timer showing time remaining on tasks or locks
import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  Easing,
} from "react-native-reanimated";
import colors from "@/constants/colors";

interface CountdownTimerProps {
  deadline: number; // Unix timestamp (ms)
  accentColor?: string;
  label?: string;
  onExpire?: () => void;
  compact?: boolean;
}

function formatTimeRemaining(ms: number): { hours: string; minutes: string; seconds: string } {
  const total = Math.max(0, ms);
  const totalSeconds = Math.floor(total / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return {
    hours: String(hours).padStart(2, "0"),
    minutes: String(minutes).padStart(2, "0"),
    seconds: String(seconds).padStart(2, "0"),
  };
}

function TimeUnit({ value, label, color }: { value: string; label: string; color: string }) {
  return (
    <View style={styles.timeUnit}>
      <Text style={[styles.timeValue, { color }]}>{value}</Text>
      <Text style={styles.timeLabel}>{label}</Text>
    </View>
  );
}

export function CountdownTimer({
  deadline,
  accentColor = colors.accent,
  label = "Time Remaining",
  onExpire,
  compact = false,
}: CountdownTimerProps) {
  const [remaining, setRemaining] = useState(() => deadline - Date.now());
  const colonOpacity = useSharedValue(1);

  // Blinking colon animation
  useEffect(() => {
    colonOpacity.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 500 }),
        withTiming(0.2, { duration: 500 })
      ),
      -1,
      false
    );
  }, []);

  // Countdown tick
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      const diff = deadline - now;
      setRemaining(diff);
      if (diff <= 0) {
        clearInterval(interval);
        onExpire?.();
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [deadline, onExpire]);

  const colonStyle = useAnimatedStyle(() => ({
    opacity: colonOpacity.value,
  }));

  const { hours, minutes, seconds } = formatTimeRemaining(remaining);
  const isUrgent = remaining < 60 * 60 * 1000; // Less than 1 hour
  const displayColor = isUrgent ? colors.danger : accentColor;

  if (compact) {
    return (
      <View style={styles.compactContainer}>
        <Text style={[styles.compactTime, { color: displayColor }]}>
          {hours}:{minutes}:{seconds}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.timerRow}>
        <TimeUnit value={hours} label="HRS" color={displayColor} />
        <Animated.Text style={[styles.colon, { color: displayColor }, colonStyle]}>:</Animated.Text>
        <TimeUnit value={minutes} label="MIN" color={displayColor} />
        <Animated.Text style={[styles.colon, { color: displayColor }, colonStyle]}>:</Animated.Text>
        <TimeUnit value={seconds} label="SEC" color={displayColor} />
      </View>
      {isUrgent && (
        <Text style={styles.urgentText}>Deadline approaching!</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    gap: 8,
  },
  label: {
    fontSize: 11,
    fontFamily: "Poppins_600SemiBold",
    color: colors.textMuted,
    letterSpacing: 2,
    textTransform: "uppercase",
  },
  timerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  timeUnit: {
    alignItems: "center",
    minWidth: 56,
  },
  timeValue: {
    fontSize: 36,
    fontFamily: "Poppins_700Bold",
    lineHeight: 44,
  },
  timeLabel: {
    fontSize: 9,
    fontFamily: "Poppins_600SemiBold",
    color: colors.textMuted,
    letterSpacing: 1.5,
  },
  colon: {
    fontSize: 32,
    fontFamily: "Poppins_700Bold",
    marginBottom: 12,
  },
  urgentText: {
    fontSize: 12,
    fontFamily: "Poppins_600SemiBold",
    color: colors.danger,
    letterSpacing: 0.5,
  },
  compactContainer: {},
  compactTime: {
    fontSize: 16,
    fontFamily: "Poppins_700Bold",
  },
});
