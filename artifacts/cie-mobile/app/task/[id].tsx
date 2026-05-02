import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AvatarStack } from "@/components/AvatarStack";
import { PriorityBadge } from "@/components/PriorityBadge";
import type { Status } from "@/context/TaskContext";
import { getDaysLeft, useTaskContext } from "@/context/TaskContext";
import { useColors } from "@/hooks/useColors";

const STATUS_LABELS: Record<Status, string> = {
  pending: "Pending",
  accepted: "Accepted",
  in_progress: "In Progress",
  completed: "Completed",
  approved: "Approved",
  rejected: "Rejected",
};

const STATUS_NEXT: Partial<Record<Status, { label: string; next: Status }>> = {
  pending: { label: "Accept Task", next: "accepted" },
  accepted: { label: "Start Task", next: "in_progress" },
  in_progress: { label: "Mark Complete", next: "completed" },
  completed: { label: "Approve", next: "approved" },
};

export default function TaskDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const { getTask, updateTask, deleteTask } = useTaskContext();

  const task = getTask(id ?? "");
  const [updating, setUpdating] = useState(false);

  if (!task) {
    return (
      <View style={[styles.notFound, { backgroundColor: colors.background }]}>
        <Feather name="alert-circle" size={40} color={colors.mutedForeground} />
        <Text style={[styles.notFoundText, { color: colors.foreground }]}>Task not found</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={[styles.backLink, { color: colors.primary }]}>Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const daysLeft = getDaysLeft(task.deadline);
  const daysText = daysLeft < 0 ? `${Math.abs(daysLeft)} days overdue` : daysLeft === 0 ? "Due today" : `${daysLeft} days left`;
  const nextAction = STATUS_NEXT[task.status];

  function handleStatusAdvance() {
    if (!nextAction) return;
    setUpdating(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    updateTask(task!.id, { status: nextAction.next });
    setTimeout(() => setUpdating(false), 400);
  }

  function handleDelete() {
    Alert.alert("Delete Task", "Are you sure you want to delete this task?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          deleteTask(task!.id);
          router.back();
        },
      },
    ]);
  }

  const deadline = new Date(task.deadline);
  const deadlineStr = deadline.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: bottomPad + 100 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero card */}
        <View style={[styles.heroCard, { backgroundColor: colors.primary }]}>
          <View style={styles.heroTop}>
            <PriorityBadge priority={task.priority} />
            <View style={[styles.daysChip, { backgroundColor: "rgba(255,255,255,0.2)" }]}>
              <Text style={styles.daysText}>{daysText}</Text>
            </View>
          </View>
          <Text style={styles.heroTitle}>{task.title}</Text>
          {task.assignees.length > 0 && (
            <AvatarStack assignees={task.assignees} size={32} max={5} light />
          )}
        </View>

        {/* Status */}
        <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Row icon="activity" label="Status" value={STATUS_LABELS[task.status]} colors={colors} />
          <Row icon="calendar" label="Deadline" value={deadlineStr} colors={colors} />
          {task.attachmentCount > 0 && (
            <Row icon="paperclip" label="Attachments" value={`${task.attachmentCount} file${task.attachmentCount !== 1 ? "s" : ""}`} colors={colors} />
          )}
        </View>

        {/* Progress */}
        <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.progressHeader}>
            <Text style={[styles.progressLabel, { color: colors.foreground }]}>Progress</Text>
            <Text style={[styles.progressPct, { color: colors.primary }]}>{task.progress}%</Text>
          </View>
          <View style={[styles.progressBg, { backgroundColor: colors.muted }]}>
            <View
              style={[
                styles.progressFill,
                { width: `${task.progress}%` as any, backgroundColor: colors.primary },
              ]}
            />
          </View>

          {/* Progress slider buttons */}
          <View style={styles.progressBtns}>
            {[0, 25, 50, 75, 100].map((pct) => (
              <TouchableOpacity
                key={pct}
                style={[
                  styles.pctBtn,
                  {
                    backgroundColor: task.progress === pct ? colors.primary : colors.muted,
                  },
                ]}
                onPress={() => {
                  Haptics.selectionAsync();
                  updateTask(task.id, { progress: pct });
                }}
              >
                <Text
                  style={[
                    styles.pctText,
                    { color: task.progress === pct ? "#FFFFFF" : colors.mutedForeground },
                  ]}
                >
                  {pct}%
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Description */}
        {task.description ? (
          <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.descLabel, { color: colors.mutedForeground }]}>Description</Text>
            <Text style={[styles.descText, { color: colors.foreground }]}>{task.description}</Text>
          </View>
        ) : null}

        {/* Delete */}
        <TouchableOpacity
          style={[styles.deleteBtn, { borderColor: colors.high }]}
          onPress={handleDelete}
        >
          <Feather name="trash-2" size={16} color={colors.high} />
          <Text style={[styles.deleteBtnText, { color: colors.high }]}>Delete Task</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Action button */}
      {nextAction && (
        <View style={[styles.actionBar, { paddingBottom: bottomPad + 8 }]}>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: updating ? colors.mutedForeground : colors.primary }]}
            onPress={handleStatusAdvance}
            activeOpacity={0.85}
            disabled={updating}
          >
            <Text style={styles.actionBtnText}>
              {updating ? "Updating…" : nextAction.label}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

function Row({
  icon,
  label,
  value,
  colors,
}: {
  icon: React.ComponentProps<typeof Feather>["name"];
  label: string;
  value: string;
  colors: ReturnType<typeof import("@/hooks/useColors").useColors>;
}) {
  return (
    <View style={[rowStyles.row, { borderBottomColor: colors.border }]}>
      <View style={rowStyles.left}>
        <Feather name={icon} size={14} color={colors.mutedForeground} />
        <Text style={[rowStyles.label, { color: colors.mutedForeground }]}>{label}</Text>
      </View>
      <Text style={[rowStyles.value, { color: colors.foreground }]}>{value}</Text>
    </View>
  );
}

const rowStyles = StyleSheet.create({
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  left: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  label: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  value: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    maxWidth: "60%",
    textAlign: "right",
  },
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  notFound: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  notFoundText: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
  },
  backLink: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  heroCard: {
    borderRadius: 20,
    padding: 20,
    marginBottom: 14,
    gap: 12,
  },
  heroTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  daysChip: {
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  daysText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  heroTitle: {
    color: "#FFFFFF",
    fontSize: 22,
    fontFamily: "Inter_700Bold",
  },
  infoCard: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
  },
  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  progressLabel: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  progressPct: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
  },
  progressBg: {
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
    marginBottom: 12,
  },
  progressFill: {
    height: "100%",
    borderRadius: 4,
  },
  progressBtns: {
    flexDirection: "row",
    gap: 8,
    justifyContent: "center",
  },
  pctBtn: {
    flex: 1,
    borderRadius: 8,
    paddingVertical: 6,
    alignItems: "center",
  },
  pctText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
  },
  descLabel: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  descText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    lineHeight: 21,
  },
  deleteBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 14,
    borderWidth: 1.5,
    paddingVertical: 12,
    marginTop: 4,
  },
  deleteBtnText: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  actionBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingTop: 12,
    backgroundColor: "transparent",
  },
  actionBtn: {
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: "center",
  },
  actionBtnText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontFamily: "Inter_700Bold",
  },
});
