import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useColors } from "@/hooks/useColors";
import type { Priority } from "@/context/TaskContext";

interface Props {
  priority: Priority;
  small?: boolean;
}

export function PriorityBadge({ priority, small }: Props) {
  const colors = useColors();

  const config = {
    high: { label: "High", color: colors.high, bg: colors.highBg },
    medium: { label: "Medium", color: colors.medium, bg: colors.mediumBg },
    low: { label: "Low", color: colors.low, bg: colors.lowBg },
  };

  const { label, color, bg } = config[priority];
  const fontSize = small ? 10 : 12;
  const paddingH = small ? 6 : 8;
  const paddingV = small ? 2 : 3;

  return (
    <View style={[styles.badge, { backgroundColor: bg, paddingHorizontal: paddingH, paddingVertical: paddingV }]}>
      <Text style={[styles.text, { color, fontSize }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: 20,
    alignSelf: "flex-start",
  },
  text: {
    fontFamily: "Inter_600SemiBold",
  },
});
