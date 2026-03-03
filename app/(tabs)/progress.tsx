// ProgressScreen - XP, level, and stats overview
import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import colors from "@/constants/colors";
import { useApp } from "@/context/AppContext";
import { XPBar } from "@/components/XPBar";
import { StatCard } from "@/components/StatCard";

export default function ProgressScreen() {
  const insets = useSafeAreaInsets();
  const { profile } = useApp();

  if (!profile) {
    return (
      <View style={[styles.container, styles.center]}>
        <Ionicons name="hourglass-outline" size={36} color={colors.textMuted} />
      </View>
    );
  }

  const totalTasks = profile.tasksCompleted + profile.tasksFailed;
  const winRate = totalTasks > 0 ? Math.round((profile.tasksCompleted / totalTasks) * 100) : 0;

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
          <Text style={styles.title}>Progress</Text>
          <Text style={styles.subtitle}>Your discipline journey</Text>
        </View>

        {/* XP Level Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="trophy" size={20} color={colors.warning} />
            <Text style={styles.cardTitle}>Level Progress</Text>
          </View>
          <XPBar totalXP={profile.totalXP} />
        </View>

        {/* Streak Section */}
        <View style={styles.sectionLabel}>
          <Text style={styles.sectionTitle}>Streaks</Text>
        </View>
        <View style={styles.statRow}>
          <StatCard
            label="Current Streak"
            value={profile.currentStreak}
            icon="flame"
            accentColor="#FF7A00"
            subtitle="days"
          />
          <StatCard
            label="Best Streak"
            value={profile.longestStreak}
            icon="medal"
            accentColor={colors.warning}
            subtitle="all time"
          />
        </View>

        {/* Performance Section */}
        <View style={styles.sectionLabel}>
          <Text style={styles.sectionTitle}>Performance</Text>
        </View>
        <View style={styles.statRow}>
          <StatCard
            label="Completed"
            value={profile.tasksCompleted}
            icon="checkmark-circle"
            accentColor={colors.success}
            subtitle="tasks"
          />
          <StatCard
            label="Failed"
            value={profile.tasksFailed}
            icon="close-circle"
            accentColor={colors.danger}
            subtitle="tasks"
          />
        </View>
        <View style={styles.statRow}>
          <StatCard
            label="Win Rate"
            value={`${winRate}%`}
            icon="bar-chart"
            accentColor={colors.accent}
          />
          <StatCard
            label="Total XP"
            value={profile.totalXP.toLocaleString()}
            icon="star"
            accentColor={colors.accentPurple}
          />
        </View>

        {/* Category XP breakdown */}
        <View style={styles.sectionLabel}>
          <Text style={styles.sectionTitle}>XP Per Category</Text>
        </View>
        <View style={styles.card}>
          {(Object.entries(colors.categories) as [string, string][]).map(([cat, color]) => (
            <View key={cat} style={styles.catRow}>
              <View style={[styles.catDot, { backgroundColor: color }]} />
              <Text style={styles.catName}>{cat}</Text>
              <View style={styles.catBarTrack}>
                <View style={[styles.catBar, { backgroundColor: color, width: "100%" }]} />
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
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
  header: {
    gap: 4,
  },
  title: {
    fontSize: 28,
    fontFamily: "Poppins_700Bold",
    color: colors.text,
  },
  subtitle: {
    fontSize: 14,
    fontFamily: "Poppins_400Regular",
    color: colors.textMuted,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 20,
    gap: 16,
    borderWidth: 1,
    borderColor: colors.cardBorder,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cardTitle: {
    fontSize: 15,
    fontFamily: "Poppins_600SemiBold",
    color: colors.text,
  },
  sectionLabel: {
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: "Poppins_700Bold",
    color: colors.text,
  },
  statRow: {
    flexDirection: "row",
    gap: 12,
  },
  catRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  catDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  catName: {
    fontSize: 13,
    fontFamily: "Poppins_400Regular",
    color: colors.textSecondary,
    width: 120,
  },
  catBarTrack: {
    flex: 1,
    height: 6,
    backgroundColor: colors.surface,
    borderRadius: 3,
    overflow: "hidden",
  },
  catBar: {
    height: "100%",
    borderRadius: 3,
    opacity: 0.7,
  },
});
