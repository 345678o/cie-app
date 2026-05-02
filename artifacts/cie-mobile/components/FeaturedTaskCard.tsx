import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { AvatarStack } from "./AvatarStack";
import { PriorityBadge } from "./PriorityBadge";
import type { Task } from "@/context/TaskContext";
import { getDaysLeft } from "@/context/TaskContext";

interface Props {
  task: Task;
}

export function FeaturedTaskCard({ task }: Props) {
  const daysLeft = getDaysLeft(task.deadline);
  const daysText = daysLeft < 0 ? "Overdue" : daysLeft === 0 ? "Due today" : `${daysLeft} days left`;

  return (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.85}
      onPress={() => router.push({ pathname: "/task/[id]", params: { id: task.id } })}
    >
      <View style={styles.topRow}>
        <View style={styles.daysChip}>
          <Text style={styles.daysText}>{daysText}</Text>
        </View>
        <TouchableOpacity style={styles.menuBtn}>
          <Feather name="more-horizontal" size={18} color="rgba(255,255,255,0.8)" />
        </TouchableOpacity>
      </View>

      <Text style={styles.title}>{task.title}</Text>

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
    backgroundColor: "#7C3AED",
    borderRadius: 20,
    padding: 18,
    minHeight: 140,
    justifyContent: "space-between",
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  daysChip: {
    backgroundColor: "rgba(255,255,255,0.2)",
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  daysText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  menuBtn: {
    padding: 4,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    flex: 1,
    marginBottom: 12,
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
    marginTop: 12,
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
