import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Priority } from "@/context/TaskContext";
import { useTaskContext } from "@/context/TaskContext";
import { useNotifications } from "@/context/NotificationContext";
import { useColors } from "@/hooks/useColors";

const ASSIGNEES = [
  { id: "1", name: "Alex Kim",    initials: "AK", color: "#7C3AED" },
  { id: "2", name: "Sam Park",    initials: "SP", color: "#F59E0B" },
  { id: "3", name: "Jordan Lee",  initials: "JL", color: "#22C55E" },
  { id: "4", name: "Casey Wong",  initials: "CW", color: "#EF4444" },
  { id: "5", name: "Rohan Gupta", initials: "RG", color: "#1D4ED8" },
  { id: "6", name: "Sneha Patel", initials: "NS", color: "#DB2777" },
];

type PriorityCfg = { label: string; bg: string; text: string; active: string };
const PRIORITY_CONFIG: Record<Priority, PriorityCfg> = {
  high:   { label: "High",   bg: "#FEE2E2", text: "#DC2626", active: "#DC2626" },
  medium: { label: "Medium", bg: "#FEF3C7", text: "#B45309", active: "#F59E0B" },
  low:    { label: "Low",    bg: "#DCFCE7", text: "#15803D", active: "#22C55E" },
};

function buildDateRange(): Date[] {
  const days: Date[] = [];
  const base = new Date();
  base.setHours(0, 0, 0, 0);
  for (let i = -2; i <= 27; i++) {
    const d = new Date(base);
    d.setDate(d.getDate() + i);
    days.push(d);
  }
  return days;
}

const DAY_ABBR = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DATE_RANGE = buildDateRange();

function toISO(d: Date) {
  return d.toISOString().split("T")[0];
}

export default function CreateTaskScreen() {
  const colors   = useColors();
  const insets   = useSafeAreaInsets();
  const topPad   = Platform.OS === "web" ? 67 : insets.top;
  const botPad   = Platform.OS === "web" ? 34 : insets.bottom;
  const { addTask } = useTaskContext();
  const { addNotification } = useNotifications();

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [title,       setTitle]       = useState("");
  const [description, setDescription] = useState("");
  const [priority,    setPriority]    = useState<Priority>("medium");
  const [deadline,    setDeadline]    = useState(toISO(today));
  const [startTime,   setStartTime]   = useState("09:00 AM");
  const [endTime,     setEndTime]     = useState("10:00 AM");
  const [assignees,   setAssignees]   = useState<string[]>(["1"]);

  const dateScrollRef = useRef<ScrollView>(null);

  function toggleAssignee(id: string) {
    Haptics.selectionAsync();
    setAssignees((prev) =>
      prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]
    );
  }

  function handleCreate() {
    if (!title.trim()) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const selectedAssignees = ASSIGNEES.filter((a) => assignees.includes(a.id));
    addTask({
      title:           title.trim(),
      description:     description.trim(),
      priority,
      status:          "pending",
      deadline:        new Date(deadline + "T23:59:59").toISOString(),
      assignees:       selectedAssignees.map((a) => ({ id: a.id, name: a.name, color: a.color })),
      attachmentCount: 0,
    });
    if (selectedAssignees.length > 0) {
      const names = selectedAssignees.map((a) => a.name.split(" ")[0]).join(", ");
      addNotification({
        type:    "task",
        title:   `New task assigned: ${title.trim()}`,
        body:    `Assigned to ${names} · Due ${new Date(deadline + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}`,
        read:    false,
        sourceId: undefined,
      });
    }
    router.back();
  }

  const canCreate = title.trim().length > 0;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {/* Custom header */}
      <View style={[styles.header, { paddingTop: topPad + 6, borderBottomColor: colors.border }]}>
        <TouchableOpacity
          style={[styles.backBtn, { backgroundColor: colors.muted }]}
          onPress={() => router.back()}
        >
          <Feather name="x" size={18} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.foreground }]}>Create new task</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: botPad + 130 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── Horizontal date picker ── */}
        <View style={styles.dateSection}>
          <Text style={[styles.dateLabel, { color: colors.mutedForeground, paddingHorizontal: 20 }]}>
            DEADLINE
          </Text>
          <ScrollView
            ref={dateScrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.datePicker}
            onLayout={() => {
              const idx = DATE_RANGE.findIndex((d) => toISO(d) === deadline);
              if (idx > 1)
                dateScrollRef.current?.scrollTo({ x: (idx - 1) * 72, animated: false });
            }}
          >
            {DATE_RANGE.map((d, i) => {
              const iso     = toISO(d);
              const isToday = iso === toISO(today);
              const isSel   = iso === deadline;
              const isWkend = d.getDay() === 0 || d.getDay() === 6;
              const cfg     = PRIORITY_CONFIG[priority];
              return (
                <TouchableOpacity
                  key={i}
                  style={[
                    styles.dateCell,
                    {
                      backgroundColor: isSel ? cfg.active : colors.card,
                      borderColor:     isSel ? cfg.active : isToday ? colors.primary : colors.border,
                      borderWidth:     isToday && !isSel ? 1.5 : 1,
                    },
                  ]}
                  onPress={() => { Haptics.selectionAsync(); setDeadline(iso); }}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.dateCellDay, {
                    color: isSel ? "rgba(255,255,255,0.8)" : isWkend ? "#DC2626" : colors.mutedForeground,
                  }]}>
                    {DAY_ABBR[d.getDay()]}
                  </Text>
                  <Text style={[styles.dateCellNum, {
                    color: isSel ? "#FFF" : isToday ? colors.primary : colors.foreground,
                  }]}>
                    {d.getDate()}
                  </Text>
                  {isToday && (
                    <View style={[styles.todayDot, { backgroundColor: isSel ? "#FFF" : colors.primary }]} />
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        <View style={styles.form}>
          {/* Task name */}
          <View style={styles.field}>
            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>TASK NAME</Text>
            <TextInput
              style={[styles.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
              placeholder="What needs to be done?"
              placeholderTextColor={colors.mutedForeground}
              value={title}
              onChangeText={setTitle}
              autoFocus
              returnKeyType="next"
              maxLength={80}
            />
          </View>

          {/* Description */}
          <View style={styles.field}>
            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>DESCRIPTION (OPTIONAL)</Text>
            <TextInput
              style={[styles.input, styles.textArea, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
              placeholder="Add more detail..."
              placeholderTextColor={colors.mutedForeground}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
              maxLength={300}
            />
          </View>

          {/* Time row */}
          <View style={styles.timeRow}>
            <View style={[styles.field, { flex: 1 }]}>
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>START TIME</Text>
              <View style={[styles.timeInput, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Feather name="clock" size={15} color={colors.mutedForeground} />
                <TextInput
                  style={[styles.timeText, { color: colors.foreground }]}
                  value={startTime}
                  onChangeText={setStartTime}
                  placeholder="09:00 AM"
                  placeholderTextColor={colors.mutedForeground}
                />
              </View>
            </View>
            <View style={[styles.field, { flex: 1 }]}>
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>END TIME</Text>
              <View style={[styles.timeInput, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Feather name="clock" size={15} color={colors.mutedForeground} />
                <TextInput
                  style={[styles.timeText, { color: colors.foreground }]}
                  value={endTime}
                  onChangeText={setEndTime}
                  placeholder="10:00 AM"
                  placeholderTextColor={colors.mutedForeground}
                />
              </View>
            </View>
          </View>

          {/* Priority */}
          <View style={styles.field}>
            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>PRIORITY</Text>
            <View style={styles.priorityRow}>
              {(["high", "medium", "low"] as Priority[]).map((p) => {
                const cfg    = PRIORITY_CONFIG[p];
                const active = priority === p;
                return (
                  <TouchableOpacity
                    key={p}
                    style={[
                      styles.priorityBtn,
                      { backgroundColor: active ? cfg.active : cfg.bg, borderColor: active ? cfg.active : "transparent" },
                    ]}
                    onPress={() => { Haptics.selectionAsync(); setPriority(p); }}
                    activeOpacity={0.8}
                  >
                    <Feather
                      name={p === "high" ? "alert-circle" : p === "medium" ? "minus-circle" : "check-circle"}
                      size={14}
                      color={active ? "#FFF" : cfg.text}
                    />
                    <Text style={[styles.priorityLabel, { color: active ? "#FFF" : cfg.text }]}>
                      {cfg.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Assign to */}
          <View style={styles.field}>
            <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>ASSIGN TO</Text>
            <View style={styles.assigneeGrid}>
              {ASSIGNEES.map((a) => {
                const selected = assignees.includes(a.id);
                return (
                  <TouchableOpacity
                    key={a.id}
                    style={[
                      styles.assigneeChip,
                      {
                        backgroundColor: selected ? a.color : colors.muted,
                        borderColor:     selected ? a.color : colors.border,
                      },
                    ]}
                    onPress={() => toggleAssignee(a.id)}
                    activeOpacity={0.75}
                  >
                    <View style={[styles.assigneeAvatar, {
                      backgroundColor: selected ? "rgba(255,255,255,0.25)" : `${a.color}22`,
                    }]}>
                      <Text style={[styles.assigneeInitials, { color: selected ? "#FFF" : a.color }]}>
                        {a.initials}
                      </Text>
                    </View>
                    <Text style={[styles.assigneeName, { color: selected ? "#FFF" : colors.foreground }]} numberOfLines={1}>
                      {a.name}
                    </Text>
                    {selected && <Feather name="check" size={13} color="#FFF" />}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Sticky CTA */}
      <View style={[styles.footer, { paddingBottom: botPad + 8, borderTopColor: colors.border, backgroundColor: colors.background }]}>
        {title.trim() ? (
          <View style={[styles.previewPill, { backgroundColor: PRIORITY_CONFIG[priority].bg }]}>
            <Feather name="clipboard" size={13} color={PRIORITY_CONFIG[priority].text} />
            <Text style={[styles.previewText, { color: PRIORITY_CONFIG[priority].text }]} numberOfLines={1}>
              {title.trim()}
            </Text>
            <View style={[styles.previewDot, { backgroundColor: PRIORITY_CONFIG[priority].active }]} />
          </View>
        ) : null}
        <TouchableOpacity
          style={[styles.createBtn, { backgroundColor: canCreate ? colors.primary : colors.muted }]}
          onPress={handleCreate}
          disabled={!canCreate}
          activeOpacity={0.85}
        >
          <Feather name="plus" size={18} color={canCreate ? "#FFF" : colors.mutedForeground} />
          <Text style={[styles.createBtnText, { color: canCreate ? "#FFF" : colors.mutedForeground }]}>
            Create task
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: 10,
    alignItems: "center", justifyContent: "center",
  },
  headerTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  dateSection: { paddingTop: 20, paddingBottom: 8, gap: 10 },
  dateLabel:   { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8, marginBottom: 2 },
  datePicker:  { paddingHorizontal: 16, gap: 8 },
  dateCell: {
    width: 62, borderRadius: 18,
    paddingVertical: 10, alignItems: "center", gap: 3,
  },
  dateCellDay: { fontSize: 11, fontFamily: "Inter_500Medium" },
  dateCellNum: { fontSize: 20, fontFamily: "Inter_700Bold" },
  todayDot:    { width: 5, height: 5, borderRadius: 3 },
  form:        { paddingHorizontal: 20, gap: 20, paddingTop: 12 },
  field:       { gap: 8 },
  fieldLabel:  { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8 },
  input: {
    borderRadius: 14, borderWidth: 1,
    paddingHorizontal: 16, paddingVertical: 14,
    fontSize: 15, fontFamily: "Inter_400Regular",
  },
  textArea:    { minHeight: 80, paddingTop: 12 },
  timeRow:     { flexDirection: "row", gap: 12 },
  timeInput: {
    flexDirection: "row", alignItems: "center", gap: 10,
    borderRadius: 14, borderWidth: 1,
    paddingHorizontal: 14, paddingVertical: 12,
  },
  timeText:    { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  priorityRow: { flexDirection: "row", gap: 10 },
  priorityBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 6, borderRadius: 14, paddingVertical: 12, borderWidth: 1.5,
  },
  priorityLabel: { fontSize: 14, fontFamily: "Inter_700Bold" },
  assigneeGrid:  { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  assigneeChip: {
    flexDirection: "row", alignItems: "center", gap: 8,
    borderRadius: 14, paddingVertical: 8, paddingHorizontal: 10, borderWidth: 1.5,
  },
  assigneeAvatar: {
    width: 28, height: 28, borderRadius: 14,
    alignItems: "center", justifyContent: "center",
  },
  assigneeInitials: { fontSize: 11, fontFamily: "Inter_700Bold" },
  assigneeName: { fontSize: 13, fontFamily: "Inter_500Medium", maxWidth: 80 },
  footer: {
    position: "absolute", bottom: 0, left: 0, right: 0,
    paddingHorizontal: 20, paddingTop: 12, gap: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  previewPill: {
    flexDirection: "row", alignItems: "center", gap: 8,
    borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8,
  },
  previewText: { flex: 1, fontSize: 13, fontFamily: "Inter_600SemiBold" },
  previewDot:  { width: 8, height: 8, borderRadius: 4 },
  createBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 8, borderRadius: 18, paddingVertical: 16,
  },
  createBtnText: { fontSize: 16, fontFamily: "Inter_700Bold" },
});
