// XPBar.tsx - Animated XP progress bar showing level progress
import React, { useEffect } from "react";
import { View, Text, StyleSheet } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  Easing,
} from "react-native-reanimated";
import colors from "@/constants/colors";
import { calculateLevel, levelProgress, getLevelTitle, xpToNextLevel } from "@/utils/levelCalculator";

interface XPBarProps {
  totalXP: number;
  compact?: boolean;
}

export function XPBar({ totalXP, compact = false }: XPBarProps) {
  const level = calculateLevel(totalXP);
  const progress = levelProgress(totalXP);
  const title = getLevelTitle(level);
  const toNext = xpToNextLevel(totalXP);

  const barWidth = useSharedValue(0);

  useEffect(() => {
    barWidth.value = withDelay(
      300,
      withTiming(progress, { duration: 1000, easing: Easing.out(Easing.ease) })
    );
  }, [progress]);

  const barStyle = useAnimatedStyle(() => ({
    width: `${barWidth.value * 100}%`,
  }));

  if (compact) {
    return (
      <View style={styles.compactContainer}>
        <View style={styles.compactHeader}>
          <Text style={styles.compactLevel}>LVL {level}</Text>
          <Text style={styles.compactXP}>{totalXP} XP</Text>
        </View>
        <View style={styles.barTrack}>
          <Animated.View style={[styles.barFill, barStyle]} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.levelTitle}>{title}</Text>
          <Text style={styles.levelNumber}>Level {level}</Text>
        </View>
        <View style={styles.xpInfo}>
          <Text style={styles.totalXP}>{totalXP.toLocaleString()} XP</Text>
          <Text style={styles.toNext}>{toNext} to next</Text>
        </View>
      </View>
      <View style={styles.barTrack}>
        <Animated.View style={[styles.barFill, barStyle]} />
        <Animated.View style={[styles.barGlow, barStyle]} />
      </View>
      <View style={styles.footer}>
        <Text style={styles.progressText}>{Math.round(progress * 100)}% to Level {level + 1}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  levelTitle: {
    fontSize: 12,
    fontFamily: "Poppins_600SemiBold",
    color: colors.accent,
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  levelNumber: {
    fontSize: 22,
    fontFamily: "Poppins_700Bold",
    color: colors.text,
  },
  xpInfo: {
    alignItems: "flex-end",
  },
  totalXP: {
    fontSize: 18,
    fontFamily: "Poppins_700Bold",
    color: colors.accent,
  },
  toNext: {
    fontSize: 11,
    fontFamily: "Poppins_400Regular",
    color: colors.textMuted,
  },
  barTrack: {
    height: 8,
    backgroundColor: colors.surface,
    borderRadius: 4,
    overflow: "hidden",
    position: "relative",
  },
  barFill: {
    position: "absolute",
    top: 0,
    left: 0,
    height: "100%",
    backgroundColor: colors.accent,
    borderRadius: 4,
  },
  barGlow: {
    position: "absolute",
    top: -4,
    left: 0,
    height: 16,
    backgroundColor: colors.accent,
    borderRadius: 8,
    opacity: 0.3,
  },
  footer: {
    alignItems: "flex-end",
  },
  progressText: {
    fontSize: 11,
    fontFamily: "Poppins_400Regular",
    color: colors.textMuted,
  },
  // Compact styles
  compactContainer: {
    gap: 6,
  },
  compactHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  compactLevel: {
    fontSize: 12,
    fontFamily: "Poppins_700Bold",
    color: colors.accent,
  },
  compactXP: {
    fontSize: 12,
    fontFamily: "Poppins_600SemiBold",
    color: colors.textMuted,
  },
});
