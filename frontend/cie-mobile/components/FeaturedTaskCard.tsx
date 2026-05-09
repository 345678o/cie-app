import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { AvatarStack } from "./AvatarStack";
import { PriorityBadge } from "./PriorityBadge";
import type { Task } from "@/context/TaskContext";
import { getDaysLeft } from "@/context/TaskContext";

const CARD_COLORS = [
  "#7C3AED", // purple (brand)
  "#DB2777", // pink
  "#1D4ED8", // blue
  "#B45309", // amber-dark
  "#0F766E", // teal
  "#DC2626", // red
];

interface Props {
  task: Task;
  colorIndex?: number;
}

export function FeaturedTaskCard({ task, colorIndex = 0 }: Props) {
  const daysLeft = getDaysLeft(task.deadline);
  const daysText =
    daysLeft < 0   ? "Overdue"    :
    daysLeft === 0 ? "Due today"  :
                     `${daysLeft} days left`;
  const isUrgent = daysLeft <= 1;
  const bg = CARD_COLORS[colorIndex % CARD_COLORS.length];

  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: bg }]}
      activeOpacity={0.85}
      onPress={() => router.push({ pathname: "/task/[id]", params: { id: task.id } })}
    >
      <View style={styles.topRow}>
        <View style={[styles.daysChip, isUrgent && styles.daysChipUrgent]}>
          {isUrgent && <Feather name="alert-circle" size={11} color={isUrgent ? "#FFF" : "rgba(255,255,255,0.9)"} />}
          <Text style={styles.daysText}>{daysText}</Text>
        </View>
        <TouchableOpacity style={styles.menuBtn}>
          <Feather name="more-horizontal" size={18} color="rgba(255,255,255,0.8)" />
        </TouchableOpacity>
      </View>

      <Text style={styles.title} numberOfLines={2}>{task.title}</Text>

      <View style={styles.bottomRow}>
        <AvatarStack assignees={task.assignees} size={30} max={4} light />
        <PriorityBadge priority={task.priority} />
      </View>

      {task.progress > 0 && (
        <View style={styles.progressContainer}>
          <View style={styles.progressBg}>
            <View style={[styles.progressFill, { width: `${task.progress}%` as any }]} />
          </View>
          <Text style={styles.progressText}>{task.progress}%</Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 24,
    padding: 20,
    minHeight: 155,
    justifyContent: "space-between",
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  daysChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255,255,255,0.22)",
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  daysChipUrgent: {
    backgroundColor: "rgba(0,0,0,0.25)",
  },
  daysText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  menuBtn: { padding: 4 },
  title: {
    color: "#FFFFFF",
    fontSize: 21,
    fontFamily: "Inter_700Bold",
    flex: 1,
    marginBottom: 14,
    lineHeight: 26,
  },
  bottomRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  progressContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 14,
  },
  progressBg: {
    flex: 1,
    height: 4,
    backgroundColor: "rgba(255,255,255,0.25)",
    borderRadius: 2,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 2,
  },
  progressText: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 11,
    fontFamily: "Inter_500Medium",
  },
});
