// ProfileScreen - User identity, settings, and name customization
import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Alert,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import colors from "@/constants/colors";
import { useApp } from "@/context/AppContext";
import { calculateLevel, getLevelTitle, xpToNextLevel } from "@/utils/levelCalculator";
import { saveUserProfile } from "@/utils/storage";

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { profile, refreshProfile } = useApp();
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(profile?.name ?? "");

  const avatarScale = useSharedValue(1);
  const avatarStyle = useAnimatedStyle(() => ({
    transform: [{ scale: avatarScale.value }],
  }));

  const handleAvatarPress = () => {
    avatarScale.value = withSpring(0.9, {}, () => {
      avatarScale.value = withSpring(1);
    });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handleSaveName = async () => {
    const trimmed = nameInput.trim();
    if (!trimmed || !profile) return;
    const updated = { ...profile, name: trimmed };
    await saveUserProfile(updated);
    await refreshProfile();
    setEditingName(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  if (!profile) {
    return (
      <View style={[styles.container, styles.center]}>
        <Ionicons name="hourglass-outline" size={36} color={colors.textMuted} />
      </View>
    );
  }

  const level = calculateLevel(profile.totalXP);
  const title = getLevelTitle(level);
  const toNext = xpToNextLevel(profile.totalXP);
  const memberDays = Math.floor((Date.now() - profile.createdAt) / (1000 * 60 * 60 * 24));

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
          <Text style={styles.title}>Profile</Text>
        </View>

        {/* Avatar section */}
        <View style={styles.avatarSection}>
          <Pressable onPress={handleAvatarPress}>
            <Animated.View style={[styles.avatar, avatarStyle]}>
              <Text style={styles.avatarInitial}>
                {profile.name.charAt(0).toUpperCase()}
              </Text>
              <View style={styles.levelBadge}>
                <Text style={styles.levelBadgeText}>{level}</Text>
              </View>
            </Animated.View>
          </Pressable>

          {editingName ? (
            <View style={styles.nameEdit}>
              <TextInput
                style={styles.nameInput}
                value={nameInput}
                onChangeText={setNameInput}
                autoFocus
                maxLength={20}
                returnKeyType="done"
                onSubmitEditing={handleSaveName}
                placeholderTextColor={colors.textMuted}
                selectionColor={colors.accent}
              />
              <View style={styles.nameEditActions}>
                <Pressable onPress={() => setEditingName(false)} style={styles.cancelBtn}>
                  <Ionicons name="close" size={20} color={colors.textMuted} />
                </Pressable>
                <Pressable onPress={handleSaveName} style={styles.saveBtn}>
                  <Ionicons name="checkmark" size={20} color="#000" />
                </Pressable>
              </View>
            </View>
          ) : (
            <Pressable style={styles.nameRow} onPress={() => setEditingName(true)}>
              <Text style={styles.userName}>{profile.name}</Text>
              <Ionicons name="pencil" size={16} color={colors.textMuted} />
            </Pressable>
          )}

          <Text style={styles.userTitle}>{title}</Text>
          <View style={styles.memberBadge}>
            <Ionicons name="calendar-outline" size={12} color={colors.textMuted} />
            <Text style={styles.memberText}>
              {memberDays === 0 ? "Joined today" : `${memberDays} day${memberDays === 1 ? "" : "s"} in`}
            </Text>
          </View>
        </View>

        {/* Level card */}
        <View style={styles.levelCard}>
          <View style={styles.levelCardLeft}>
            <Text style={styles.levelLabel}>LEVEL</Text>
            <Text style={styles.levelNum}>{level}</Text>
          </View>
          <View style={styles.levelCardDivider} />
          <View style={styles.levelCardRight}>
            <Text style={styles.levelDetail}>
              <Text style={styles.xpHighlight}>{toNext} XP</Text> to next level
            </Text>
            <Text style={styles.levelDetail}>Total: {profile.totalXP.toLocaleString()} XP</Text>
          </View>
        </View>

        {/* Info rows */}
        <View style={styles.infoCard}>
          <InfoRow icon="flame" label="Current Streak" value={`${profile.currentStreak} days`} color="#FF7A00" />
          <Divider />
          <InfoRow icon="medal" label="Longest Streak" value={`${profile.longestStreak} days`} color={colors.warning} />
          <Divider />
          <InfoRow icon="checkmark-circle" label="Tasks Completed" value={String(profile.tasksCompleted)} color={colors.success} />
          <Divider />
          <InfoRow icon="close-circle" label="Tasks Failed" value={String(profile.tasksFailed)} color={colors.danger} />
        </View>
      </ScrollView>
    </View>
  );
}

function InfoRow({ icon, label, value, color }: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  color: string;
}) {
  return (
    <View style={styles.infoRow}>
      <View style={[styles.infoIcon, { backgroundColor: color + "20" }]}>
        <Ionicons name={icon} size={18} color={color} />
      </View>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={[styles.infoValue, { color }]}>{value}</Text>
    </View>
  );
}

function Divider() {
  return <View style={styles.divider} />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  center: {
    justifyContent: "center",
    alignItems: "center",
  },
  scrollContent: {
    paddingTop: 16,
    gap: 16,
    paddingHorizontal: 20,
    ...(Platform.OS === "web" ? { paddingTop: 67 + 16 } : {}),
  },
  header: {},
  title: {
    fontSize: 28,
    fontFamily: "Poppins_700Bold",
    color: colors.text,
  },
  avatarSection: {
    alignItems: "center",
    paddingVertical: 24,
    gap: 8,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: colors.accentPurple,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  avatarInitial: {
    fontSize: 44,
    fontFamily: "Poppins_700Bold",
    color: "#fff",
  },
  levelBadge: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.background,
  },
  levelBadgeText: {
    fontSize: 12,
    fontFamily: "Poppins_700Bold",
    color: "#000",
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  userName: {
    fontSize: 24,
    fontFamily: "Poppins_700Bold",
    color: colors.text,
  },
  userTitle: {
    fontSize: 14,
    fontFamily: "Poppins_600SemiBold",
    color: colors.accent,
    letterSpacing: 1,
  },
  memberBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  memberText: {
    fontSize: 12,
    fontFamily: "Poppins_400Regular",
    color: colors.textMuted,
  },
  nameEdit: {
    alignItems: "center",
    gap: 8,
    width: "100%",
  },
  nameInput: {
    backgroundColor: colors.card,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 18,
    fontFamily: "Poppins_600SemiBold",
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.accent,
    width: "70%",
    textAlign: "center",
  },
  nameEditActions: {
    flexDirection: "row",
    gap: 12,
  },
  cancelBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  levelCard: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 20,
    borderWidth: 1,
    borderColor: colors.accent + "30",
  },
  levelCardLeft: {
    alignItems: "center",
  },
  levelLabel: {
    fontSize: 10,
    fontFamily: "Poppins_600SemiBold",
    color: colors.accent,
    letterSpacing: 2,
  },
  levelNum: {
    fontSize: 48,
    fontFamily: "Poppins_700Bold",
    color: colors.accent,
    lineHeight: 56,
  },
  levelCardDivider: {
    width: 1,
    height: 60,
    backgroundColor: colors.cardBorder,
  },
  levelCardRight: {
    flex: 1,
    gap: 4,
  },
  levelDetail: {
    fontSize: 14,
    fontFamily: "Poppins_400Regular",
    color: colors.textSecondary,
  },
  xpHighlight: {
    fontFamily: "Poppins_700Bold",
    color: colors.accent,
  },
  infoCard: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  infoIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  infoLabel: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Poppins_400Regular",
    color: colors.textSecondary,
  },
  infoValue: {
    fontSize: 15,
    fontFamily: "Poppins_700Bold",
  },
  divider: {
    height: 1,
    backgroundColor: colors.cardBorder,
    marginHorizontal: 16,
  },
});
