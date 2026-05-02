import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { PriorityBadge } from "./PriorityBadge";
import { AvatarStack } from "./AvatarStack";
import type { Task } from "@/context/TaskContext";
import { useColors } from "@/hooks/useColors";

interface Props {
  task: Task;
}

export function TaskRow({ task }: Props) {
  const colors = useColors();

  return (
    <TouchableOpacity
      style={[styles.row, { backgroundColor: colors.card, borderColor: colors.border }]}
      activeOpacity={0.7}
      onPress={() => router.push({ pathname: "/task/[id]", params: { id: task.id } })}
    >
      <View style={styles.left}>
        <Text style={[styles.title, { color: colors.foreground }]} numberOfLines={1}>
          {task.title}
        </Text>
        <View style={styles.meta}>
          <PriorityBadge priority={task.priority} small />
          {task.attachmentCount > 0 && (
            <View style={styles.attachmentRow}>
              <Feather name="paperclip" size={11} color={colors.mutedForeground} />
              <Text style={[styles.attachText, { color: colors.mutedForeground }]}>
                {task.attachmentCount} attachment{task.attachmentCount !== 1 ? "s" : ""}
              </Text>
            </View>
          )}
        </View>
      </View>
      <AvatarStack assignees={task.assignees} size={26} max={2} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
  },
  left: {
    flex: 1,
    marginRight: 10,
  },
  title: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    marginBottom: 6,
  },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  attachmentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  attachText: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
});
