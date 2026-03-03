// LockScreen - Dramatic lock mode screen with countdown timer
// User cannot navigate away. Only emergency call and mail options are allowed.
import React, { useCallback, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Linking,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  withSpring,
  Easing,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import colors from "@/constants/colors";
import { useApp } from "@/context/AppContext";
import { CountdownTimer } from "@/components/CountdownTimer";

export default function LockScreen() {
  const insets = useSafeAreaInsets();
  const { lockUntil, unlockApp } = useApp();

  // Redirect back if not actually locked
  useEffect(() => {
    if (!lockUntil || lockUntil <= Date.now()) {
      unlockApp().then(() => {
        router.replace("/(tabs)");
      });
    }
  }, [lockUntil]);

  // Ambient pulsing glow on the lock icon
  const glowScale = useSharedValue(1);
  const glowOpacity = useSharedValue(0.4);
  const iconShake = useSharedValue(0);

  useEffect(() => {
    glowScale.value = withRepeat(
      withSequence(
        withTiming(1.3, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
        withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
    glowOpacity.value = withRepeat(
      withSequence(
        withTiming(0.7, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
        withTiming(0.2, { duration: 1500, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );

    // Shake animation for the lock icon every 5 seconds
    const shakeInterval = setInterval(() => {
      iconShake.value = withSequence(
        withTiming(-8, { duration: 60 }),
        withTiming(8, { duration: 60 }),
        withTiming(-6, { duration: 60 }),
        withTiming(6, { duration: 60 }),
        withTiming(0, { duration: 60 })
      );
    }, 5000);

    return () => clearInterval(shakeInterval);
  }, []);

  const glowStyle = useAnimatedStyle(() => ({
    transform: [{ scale: glowScale.value }],
    opacity: glowOpacity.value,
  }));

  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: iconShake.value }],
  }));

  const handleExpire = useCallback(async () => {
    await unlockApp();
    router.replace("/(tabs)");
  }, [unlockApp]);

  const handleCall = () => {
    Linking.openURL("tel:");
  };

  const handleMail = () => {
    Linking.openURL("mailto:");
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      {/* Background radial effect */}
      <View style={styles.bgGlow} />

      {/* Lock icon with pulsing glow */}
      <View style={styles.iconSection}>
        <Animated.View style={[styles.iconGlow, glowStyle]} />
        <Animated.View style={iconStyle}>
          <View style={styles.iconContainer}>
            <Ionicons name="lock-closed" size={64} color={colors.danger} />
          </View>
        </Animated.View>
      </View>

      {/* Lock title */}
      <View style={styles.textSection}>
        <Text style={styles.lockTitle}>LOCKED</Text>
        <Text style={styles.lockSubtitle}>
          You failed to complete your mission.{"\n"}
          Discipline has consequences.
        </Text>
      </View>

      {/* Countdown timer */}
      {lockUntil && lockUntil > Date.now() && (
        <View style={styles.timerSection}>
          <CountdownTimer
            deadline={lockUntil}
            accentColor={colors.danger}
            label="Lock Expires In"
            onExpire={handleExpire}
          />
        </View>
      )}

      {/* Motivational message */}
      <View style={styles.messageCard}>
        <Ionicons name="bulb-outline" size={16} color={colors.textMuted} />
        <Text style={styles.message}>
          Use this time to reflect. When you return, you will be stronger.
        </Text>
      </View>

      {/* Emergency actions only */}
      <View style={styles.emergencySection}>
        <Text style={styles.emergencyLabel}>EMERGENCY ONLY</Text>
        <View style={styles.emergencyButtons}>
          {Platform.OS !== "web" && (
            <Pressable
              style={({ pressed }) => [styles.emergencyBtn, { opacity: pressed ? 0.7 : 1 }]}
              onPress={handleCall}
            >
              <Ionicons name="call" size={24} color={colors.success} />
              <Text style={[styles.emergencyBtnText, { color: colors.success }]}>Call</Text>
            </Pressable>
          )}
          <Pressable
            style={({ pressed }) => [styles.emergencyBtn, { opacity: pressed ? 0.7 : 1 }]}
            onPress={handleMail}
          >
            <Ionicons name="mail" size={24} color={colors.accent} />
            <Text style={[styles.emergencyBtnText, { color: colors.accent }]}>Mail</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#070008",
    alignItems: "center",
    justifyContent: "center",
    gap: 32,
    paddingHorizontal: 24,
  },
  bgGlow: {
    position: "absolute",
    width: 400,
    height: 400,
    borderRadius: 200,
    backgroundColor: colors.danger,
    opacity: 0.05,
    top: "20%",
    alignSelf: "center",
  },
  iconSection: {
    alignItems: "center",
    justifyContent: "center",
  },
  iconGlow: {
    position: "absolute",
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: colors.danger,
    opacity: 0.3,
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.dangerGlow,
    borderWidth: 2,
    borderColor: colors.danger + "50",
    alignItems: "center",
    justifyContent: "center",
  },
  textSection: {
    alignItems: "center",
    gap: 8,
  },
  lockTitle: {
    fontSize: 42,
    fontFamily: "Poppins_700Bold",
    color: colors.danger,
    letterSpacing: 8,
  },
  lockSubtitle: {
    fontSize: 15,
    fontFamily: "Poppins_400Regular",
    color: colors.textSecondary,
    textAlign: "center",
    lineHeight: 24,
  },
  timerSection: {
    backgroundColor: "rgba(255, 68, 102, 0.08)",
    borderRadius: 20,
    padding: 24,
    width: "100%",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.danger + "30",
  },
  messageCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    width: "100%",
  },
  message: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Poppins_400Regular",
    color: colors.textMuted,
    lineHeight: 20,
    fontStyle: "italic",
  },
  emergencySection: {
    alignItems: "center",
    gap: 12,
    width: "100%",
  },
  emergencyLabel: {
    fontSize: 10,
    fontFamily: "Poppins_600SemiBold",
    color: colors.textMuted,
    letterSpacing: 2,
  },
  emergencyButtons: {
    flexDirection: "row",
    gap: 16,
    justifyContent: "center",
  },
  emergencyBtn: {
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.card,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  emergencyBtnText: {
    fontSize: 13,
    fontFamily: "Poppins_600SemiBold",
  },
});
