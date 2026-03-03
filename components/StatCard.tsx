// StatCard.tsx - A glassy stat display card with icon and value
import React from "react";
import { View, Text, StyleSheet, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import colors from "@/constants/colors";

interface StatCardProps {
  label: string;
  value: string | number;
  icon: keyof typeof Ionicons.glyphMap;
  accentColor?: string;
  subtitle?: string;
}

export function StatCard({ label, value, icon, accentColor = colors.accent, subtitle }: StatCardProps) {
  return (
    <View style={[styles.card, { borderColor: accentColor + "30" }]}>
      <View style={[styles.iconWrap, { backgroundColor: accentColor + "20" }]}>
        <Ionicons name={icon} size={20} color={accentColor} />
      </View>
      <Text style={[styles.value, { color: accentColor }]}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 16,
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    ...(Platform.OS !== "web" ? {
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 4,
    } : {}),
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  value: {
    fontSize: 26,
    fontFamily: "Poppins_700Bold",
  },
  label: {
    fontSize: 11,
    fontFamily: "Poppins_600SemiBold",
    color: colors.textMuted,
    textAlign: "center",
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 10,
    fontFamily: "Poppins_400Regular",
    color: colors.textMuted,
    textAlign: "center",
  },
});
