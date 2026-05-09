import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Modal,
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
import { useUser } from "@/context/UserContext";

const STATUS_CONFIG: Record<Status, { label: string; color: string; bg: string; icon: React.ComponentProps<typeof Feather>["name"] }> = {
  pending:     { label: "Pending",     color: "#B45309", bg: "#FEF3C7", icon: "clock"         },
  accepted:    { label: "Accepted",    color: "#1D4ED8", bg: "#DBEAFE", icon: "check"         },
  in_progress: { label: "In Progress", color: "#7C3AED", bg: "#EDE9FE", icon: "activity"      },
  completed:   { label: "Completed",   color: "#15803D", bg: "#DCFCE7", icon: "check-circle"  },
  approved:    { label: "Approved",    color: "#059669", bg: "#D1FAE5", icon: "award"         },
  rejected:    { label: "Rejected",    color: "#DC2626", bg: "#FEE2E2", icon: "x-circle"      },
};

const STATUS_ORDER: Status[] = ["pending", "accepted", "in_progress", "completed", "approved"];

const STATUS_NEXT: Partial<Record<Status, { label: string; next: Status }>> = {
  pending:     { label: "Accept Task",   next: "accepted"    },
  accepted:    { label: "Start Task",    next: "in_progress" },
  in_progress: { label: "Mark Complete", next: "completed"   },
  completed:   { label: "Approve",       next: "approved"    },
};

export default function TaskDetailScreen() {
  const { id }    = useLocalSearchParams<{ id: string }>();
  const colors    = useColors();
  const insets    = useSafeAreaInsets();
  const botPad    = Platform.OS === "web" ? 34 : insets.bottom;
  const topPad    = Platform.OS === "web" ? 67 : insets.top;
  const { getTask, updateTask, deleteTask } = useTaskContext();
  const { isAdmin, isLead } = useUser();
  const canManage = isAdmin || isLead;

  const task = getTask(id ?? "");
  const [updating, setUpdating]   = useState(false);
  const [showPicker, setShowPicker] = useState(false);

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
  const daysText =
    daysLeft < 0 ? `${Math.abs(daysLeft)} days overdue` :
    daysLeft === 0 ? "Due today" :
    `${daysLeft} days left`;

  const nextAction = STATUS_NEXT[task.status];
  const statusCfg  = STATUS_CONFIG[task.status];

  function handleStatusAdvance() {
    if (!nextAction) return;
    setUpdating(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    updateTask(task!.id, { status: nextAction.next });
    setTimeout(() => setUpdating(false), 400);
  }

  function handleSetStatus(s: Status) {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    updateTask(task!.id, { status: s });
    setShowPicker(false);
  }

  function handleDelete() {
    const doDelete = () => {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      deleteTask(task!.id);
      router.back();
    };
    if (Platform.OS === "web") {
      if (window.confirm("Delete this task?")) doDelete();
      return;
    }
    Alert.alert("Delete Task", "Are you sure you want to delete this task?", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: doDelete },
    ]);
  }

  const deadline    = new Date(task.deadline);
  const deadlineStr = deadline.toLocaleDateString("en-US", {
    weekday: "long", month: "long", day: "numeric", year: "numeric",
  });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Back bar */}
      <View style={[styles.topBar, { paddingTop: topPad + 4, borderBottomColor: colors.border }]}>
        <TouchableOpacity
          style={[styles.backBtn, { backgroundColor: colors.muted }]}
          onPress={() => router.back()}
        >
          <Feather name="arrow-left" size={18} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.topBarTitle, { color: colors.foreground }]} numberOfLines={1}>
          Task Detail
        </Text>
        {canManage && (
          <TouchableOpacity
            style={[styles.moreBtn, { backgroundColor: colors.muted }]}
            onPress={() => { Haptics.selectionAsync(); setShowPicker(true); }}
          >
            <Feather name="sliders" size={16} color={colors.foreground} />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 20, paddingBottom: botPad + 110 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero card */}
        <View style={[styles.heroCard, { backgroundColor: colors.primary }]}>
          <View style={styles.heroTop}>
            <PriorityBadge priority={task.priority} />
            <View style={[styles.daysChip, { backgroundColor: "rgba(255,255,255,0.2)" }]}>
              <Feather name="clock" size={11} color="#FFF" />
              <Text style={styles.daysText}>{daysText}</Text>
            </View>
          </View>
          <Text style={styles.heroTitle}>{task.title}</Text>
          {task.assignees.length > 0 && (
            <AvatarStack assignees={task.assignees} size={32} max={5} light />
          )}
        </View>

        {/* Status pill — tappable for admin/lead */}
        <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.row, { borderBottomColor: colors.border }]}>
            <View style={styles.rowLeft}>
              <Feather name="activity" size={14} color={colors.mutedForeground} />
              <Text style={[styles.rowLabel, { color: colors.mutedForeground }]}>Status</Text>
            </View>
            <TouchableOpacity
              style={[styles.statusPill, { backgroundColor: statusCfg.bg }]}
              onPress={() => { if (canManage) { Haptics.selectionAsync(); setShowPicker(true); } }}
              activeOpacity={canManage ? 0.7 : 1}
            >
              <Feather name={statusCfg.icon} size={12} color={statusCfg.color} />
              <Text style={[styles.statusPillText, { color: statusCfg.color }]}>{statusCfg.label}</Text>
              {canManage && <Feather name="chevron-down" size={11} color={statusCfg.color} />}
            </TouchableOpacity>
          </View>

          <View style={[styles.row, { borderBottomColor: colors.border }]}>
            <View style={styles.rowLeft}>
              <Feather name="calendar" size={14} color={colors.mutedForeground} />
              <Text style={[styles.rowLabel, { color: colors.mutedForeground }]}>Deadline</Text>
            </View>
            <Text style={[styles.rowValue, { color: colors.foreground }]} numberOfLines={2}>
              {deadlineStr}
            </Text>
          </View>

          {task.attachmentCount > 0 && (
            <View style={[styles.row, { borderBottomColor: colors.border }]}>
              <View style={styles.rowLeft}>
                <Feather name="paperclip" size={14} color={colors.mutedForeground} />
                <Text style={[styles.rowLabel, { color: colors.mutedForeground }]}>Attachments</Text>
              </View>
              <Text style={[styles.rowValue, { color: colors.foreground }]}>
                {task.attachmentCount} file{task.attachmentCount !== 1 ? "s" : ""}
              </Text>
            </View>
          )}
        </View>

        {/* Assignees */}
        {task.assignees.length > 0 && (
          <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>ASSIGNED TO</Text>
            <View style={styles.assigneesList}>
              {task.assignees.map((a) => (
                <View key={a.id} style={styles.assigneeRow}>
                  <View style={[styles.assigneeAvatar, { backgroundColor: a.color }]}>
                    <Text style={styles.assigneeInitials}>
                      {a.name.split(" ").map((w) => w[0]).join("").toUpperCase().slice(0, 2)}
                    </Text>
                  </View>
                  <Text style={[styles.assigneeName, { color: colors.foreground }]}>{a.name}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Progress */}
        <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.progressHeader}>
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>PROGRESS</Text>
            <Text style={[styles.progressPct, { color: colors.primary }]}>{task.progress}%</Text>
          </View>
          <View style={[styles.progressBg, { backgroundColor: colors.muted }]}>
            <View
              style={[styles.progressFill, { width: `${task.progress}%` as any, backgroundColor: colors.primary }]}
            />
          </View>
          <View style={styles.pctBtns}>
            {[0, 25, 50, 75, 100].map((pct) => (
              <TouchableOpacity
                key={pct}
                style={[styles.pctBtn, { backgroundColor: task.progress === pct ? colors.primary : colors.muted }]}
                onPress={() => { Haptics.selectionAsync(); updateTask(task.id, { progress: pct }); }}
              >
                <Text style={[styles.pctText, { color: task.progress === pct ? "#FFF" : colors.mutedForeground }]}>
                  {pct}%
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Description */}
        {task.description ? (
          <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>DESCRIPTION</Text>
            <Text style={[styles.descText, { color: colors.foreground }]}>{task.description}</Text>
          </View>
        ) : null}

        {/* Delete */}
        {canManage && (
          <TouchableOpacity
            style={[styles.deleteBtn, { borderColor: "#DC2626" }]}
            onPress={handleDelete}
          >
            <Feather name="trash-2" size={16} color="#DC2626" />
            <Text style={[styles.deleteBtnText, { color: "#DC2626" }]}>Delete Task</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* Primary action button */}
      {nextAction && !canManage && (
        <View style={[styles.actionBar, { paddingBottom: botPad + 8 }]}>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: updating ? colors.mutedForeground : colors.primary }]}
            onPress={handleStatusAdvance}
            activeOpacity={0.85}
            disabled={updating}
          >
            <Feather name="arrow-right" size={18} color="#FFF" />
            <Text style={styles.actionBtnText}>
              {updating ? "Updating…" : nextAction.label}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Status Picker Modal */}
      <Modal
        visible={showPicker}
        transparent
        animationType="fade"
        onRequestClose={() => setShowPicker(false)}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setShowPicker(false)}
        >
          <View style={[styles.pickerSheet, { backgroundColor: colors.card }]}>
            <View style={[styles.pickerHandle, { backgroundColor: colors.border }]} />
            <Text style={[styles.pickerTitle, { color: colors.foreground }]}>Set Task Status</Text>
            <Text style={[styles.pickerSubtitle, { color: colors.mutedForeground }]}>
              Choose a status for this task
            </Text>

            <View style={styles.statusGrid}>
              {(Object.entries(STATUS_CONFIG) as [Status, typeof STATUS_CONFIG[Status]][]).map(([key, cfg]) => {
                const isActive = task.status === key;
                return (
                  <TouchableOpacity
                    key={key}
                    style={[
                      styles.statusOption,
                      {
                        backgroundColor: isActive ? cfg.bg : colors.background,
                        borderColor:     isActive ? cfg.color : colors.border,
                        borderWidth:     isActive ? 2 : 1,
                      },
                    ]}
                    onPress={() => handleSetStatus(key)}
                    activeOpacity={0.8}
                  >
                    <View style={[styles.statusOptionIcon, { backgroundColor: isActive ? cfg.color : cfg.bg }]}>
                      <Feather name={cfg.icon} size={14} color={isActive ? "#FFF" : cfg.color} />
                    </View>
                    <Text style={[styles.statusOptionLabel, { color: isActive ? cfg.color : colors.foreground }]}>
                      {cfg.label}
                    </Text>
                    {isActive && <Feather name="check" size={14} color={cfg.color} />}
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={[styles.pickerCancel, { backgroundColor: colors.muted }]}
              onPress={() => setShowPicker(false)}
            >
              <Text style={[styles.pickerCancelText, { color: colors.mutedForeground }]}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  notFound: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  notFoundText: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  backLink:     { fontSize: 14, fontFamily: "Inter_500Medium" },

  topBar: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  topBarTitle: { flex: 1, textAlign: "center", fontSize: 16, fontFamily: "Inter_600SemiBold", marginHorizontal: 8 },
  backBtn: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  moreBtn: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },

  heroCard: { borderRadius: 20, padding: 20, marginBottom: 14, gap: 12 },
  heroTop:  { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  daysChip: { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  daysText: { color: "#FFF", fontSize: 12, fontFamily: "Inter_500Medium" },
  heroTitle:{ color: "#FFF", fontSize: 22, fontFamily: "Inter_700Bold" },

  infoCard:    { borderRadius: 16, padding: 16, marginBottom: 14, borderWidth: 1, gap: 4 },
  sectionLabel:{ fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8, marginBottom: 10 },

  row:         { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  rowLeft:     { flexDirection: "row", alignItems: "center", gap: 8 },
  rowLabel:    { fontSize: 13, fontFamily: "Inter_400Regular" },
  rowValue:    { fontSize: 13, fontFamily: "Inter_500Medium", maxWidth: "55%", textAlign: "right" },

  statusPill:      { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5 },
  statusPillText:  { fontSize: 13, fontFamily: "Inter_600SemiBold" },

  assigneesList: { gap: 8 },
  assigneeRow:   { flexDirection: "row", alignItems: "center", gap: 10 },
  assigneeAvatar:{ width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center" },
  assigneeInitials:{ color: "#FFF", fontSize: 12, fontFamily: "Inter_700Bold" },
  assigneeName:  { fontSize: 14, fontFamily: "Inter_500Medium" },

  progressHeader:{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  progressPct:   { fontSize: 18, fontFamily: "Inter_700Bold" },
  progressBg:    { height: 8, borderRadius: 4, overflow: "hidden", marginVertical: 10 },
  progressFill:  { height: "100%", borderRadius: 4 },
  pctBtns:       { flexDirection: "row", gap: 8 },
  pctBtn:        { flex: 1, borderRadius: 8, paddingVertical: 7, alignItems: "center" },
  pctText:       { fontSize: 11, fontFamily: "Inter_600SemiBold" },

  descText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21 },

  deleteBtn:     { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 14, borderWidth: 1.5, paddingVertical: 12, marginTop: 4 },
  deleteBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },

  actionBar: { position: "absolute", bottom: 0, left: 0, right: 0, paddingHorizontal: 20, paddingTop: 12 },
  actionBtn:    { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 16, paddingVertical: 16 },
  actionBtnText:{ color: "#FFF", fontSize: 16, fontFamily: "Inter_700Bold" },

  /* Status picker modal */
  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.35)", justifyContent: "flex-end" },
  pickerSheet:   { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, gap: 12 },
  pickerHandle:  { width: 40, height: 4, borderRadius: 2, alignSelf: "center", marginBottom: 4 },
  pickerTitle:   { fontSize: 18, fontFamily: "Inter_700Bold" },
  pickerSubtitle:{ fontSize: 13, fontFamily: "Inter_400Regular" },
  statusGrid:    { gap: 8, marginTop: 4 },
  statusOption:  { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 14, padding: 14 },
  statusOptionIcon: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  statusOptionLabel:{ flex: 1, fontSize: 14, fontFamily: "Inter_600SemiBold" },
  pickerCancel:  { borderRadius: 14, paddingVertical: 14, alignItems: "center", marginTop: 4 },
  pickerCancelText:{ fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
