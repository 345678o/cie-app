import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Dimensions,
  FlatList,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AvatarStack } from "@/components/AvatarStack";
import { HamburgerButton } from "@/components/HamburgerButton";
import { PriorityBadge } from "@/components/PriorityBadge";
import { SearchBar } from "@/components/SearchBar";
import { TaskRow } from "@/components/TaskRow";
import type { Status, Task } from "@/context/TaskContext";
import { getDaysLeft, useTaskContext } from "@/context/TaskContext";
import { useColors } from "@/hooks/useColors";

const { width: SCREEN_W } = Dimensions.get("window");
const COLUMN_W = Math.min(256, SCREEN_W * 0.70);

const LIST_FILTERS: { label: string; value: Status | "all" }[] = [
  { label: "All",         value: "all"         },
  { label: "In Progress", value: "in_progress" },
  { label: "Pending",     value: "pending"     },
  { label: "Completed",   value: "completed"   },
];

const KANBAN_COLS = [
  {
    id: "todo",
    label: "To Do",
    statuses: ["pending", "rejected"] as Status[],
    color: "#B45309",
    bg:    "#FEF3C7",
    dot:   "#F59E0B",
  },
  {
    id: "active",
    label: "In Progress",
    statuses: ["accepted", "in_progress"] as Status[],
    color: "#6D28D9",
    bg:    "#EDE9FE",
    dot:   "#7C3AED",
  },
  {
    id: "done",
    label: "Done",
    statuses: ["completed", "approved"] as Status[],
    color: "#15803D",
    bg:    "#DCFCE7",
    dot:   "#22C55E",
  },
];

const PRIORITY_BORDER: Record<string, string> = {
  high:   "#DC2626",
  medium: "#F59E0B",
  low:    "#22C55E",
};

const TAB_BAR_H = 60;

function deadlineInfo(deadline: string, muted: string, mutedFg: string) {
  const d = getDaysLeft(deadline);
  if (d < 0)  return { label: `${Math.abs(d)}d overdue`, bg: "#FEE2E2", text: "#DC2626" };
  if (d === 0)return { label: "Due today",                bg: "#FEF3C7", text: "#B45309" };
  if (d <= 2) return { label: `${d}d left`,               bg: "#FEF3C7", text: "#B45309" };
  return       { label: `${d}d left`,                     bg: muted,     text: mutedFg   };
}

function KanbanCard({ task }: { task: Task }) {
  const colors = useColors();
  const chip = deadlineInfo(task.deadline, colors.muted, colors.mutedForeground);

  return (
    <TouchableOpacity
      style={[
        kStyles.card,
        {
          backgroundColor: colors.card,
          borderColor:      colors.border,
          borderLeftColor:  PRIORITY_BORDER[task.priority],
        },
      ]}
      onPress={() => {
        Haptics.selectionAsync();
        router.push({ pathname: "/task/[id]", params: { id: task.id } });
      }}
      activeOpacity={0.82}
    >
      <Text style={[kStyles.title, { color: colors.foreground }]} numberOfLines={2}>
        {task.title}
      </Text>

      <View style={[kStyles.chip, { backgroundColor: chip.bg }]}>
        <Feather name="clock" size={10} color={chip.text} />
        <Text style={[kStyles.chipText, { color: chip.text }]}>{chip.label}</Text>
      </View>

      {task.progress > 0 && (
        <View style={kStyles.progressWrap}>
          <View style={[kStyles.progressBg, { backgroundColor: colors.muted }]}>
            <View
              style={[
                kStyles.progressFill,
                {
                  width: `${task.progress}%` as any,
                  backgroundColor: PRIORITY_BORDER[task.priority],
                },
              ]}
            />
          </View>
          <Text style={[kStyles.progressLabel, { color: colors.mutedForeground }]}>
            {task.progress}%
          </Text>
        </View>
      )}

      <View style={kStyles.footer}>
        <AvatarStack assignees={task.assignees} size={22} max={3} />
        <View style={[kStyles.priorityDot, { backgroundColor: PRIORITY_BORDER[task.priority] }]} />
      </View>
    </TouchableOpacity>
  );
}

const kStyles = StyleSheet.create({
  card: {
    borderRadius: 14,
    borderWidth: 1,
    borderLeftWidth: 3,
    padding: 12,
    gap: 8,
  },
  title:        { fontSize: 13, fontFamily: "Inter_600SemiBold", lineHeight: 18 },
  chip:         { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 20, paddingHorizontal: 8, paddingVertical: 3, alignSelf: "flex-start" },
  chipText:     { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  progressWrap: { gap: 3 },
  progressBg:   { height: 4, borderRadius: 2, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 2 },
  progressLabel:{ fontSize: 9, fontFamily: "Inter_500Medium" },
  footer:       { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  priorityDot:  { width: 7, height: 7, borderRadius: 4 },
});

export default function TasksScreen() {
  const colors    = useColors();
  const insets    = useSafeAreaInsets();
  const topPad    = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const [search, setSearch]       = useState("");
  const [filter, setFilter]       = useState<Status | "all">("all");
  const [viewMode, setViewMode]   = useState<"list" | "board">("list");
  const { tasks } = useTaskContext();

  const listFiltered = useMemo(() =>
    tasks.filter((t) => {
      const q = t.title.toLowerCase().includes(search.toLowerCase());
      const f = filter === "all" || t.status === filter;
      return q && f;
    }),
  [tasks, search, filter]);

  const kanbanCols = useMemo(() =>
    KANBAN_COLS.map((col) => ({
      ...col,
      tasks: tasks.filter((t) =>
        col.statuses.includes(t.status) &&
        (!search || t.title.toLowerCase().includes(search.toLowerCase()))
      ),
    })),
  [tasks, search]);

  const totalDone = tasks.filter((t) => t.status === "completed" || t.status === "approved").length;
  const totalActive = tasks.filter((t) => t.status === "in_progress").length;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 12 }]}>
        <View style={styles.titleRow}>
          <HamburgerButton />
          <View>
            <Text style={[styles.title, { color: colors.foreground }]}>Tasks</Text>
            <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
              {totalActive} active · {totalDone} done
            </Text>
          </View>
        </View>
        <View style={styles.headerRight}>
          {/* List / Board toggle */}
          <View style={[styles.toggle, { backgroundColor: colors.muted }]}>
            <TouchableOpacity
              style={[styles.toggleBtn, viewMode === "list" && { backgroundColor: colors.card }]}
              onPress={() => { Haptics.selectionAsync(); setViewMode("list"); }}
            >
              <Feather name="list" size={15} color={viewMode === "list" ? colors.primary : colors.mutedForeground} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.toggleBtn, viewMode === "board" && { backgroundColor: colors.card }]}
              onPress={() => { Haptics.selectionAsync(); setViewMode("board"); }}
            >
              <Feather name="trello" size={15} color={viewMode === "board" ? colors.primary : colors.mutedForeground} />
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            style={[styles.addBtn, { backgroundColor: colors.primary }]}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); router.push("/create-task"); }}
          >
            <Feather name="plus" size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Search */}
      <View style={styles.searchWrap}>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Search tasks..." />
      </View>

      {viewMode === "list" ? (
        /* ── List View ── */
        <>
          <FlatList
            horizontal
            data={LIST_FILTERS}
            keyExtractor={(f) => f.value}
            contentContainerStyle={styles.chipsContent}
            showsHorizontalScrollIndicator={false}
            renderItem={({ item }) => {
              const active = filter === item.value;
              const count  = item.value === "all" ? tasks.length : tasks.filter((t) => t.status === item.value).length;
              return (
                <TouchableOpacity
                  style={[
                    styles.chip,
                    { backgroundColor: active ? colors.primary : colors.card, borderColor: active ? colors.primary : colors.border },
                  ]}
                  onPress={() => { Haptics.selectionAsync(); setFilter(item.value); }}
                >
                  <Text style={[styles.chipText, { color: active ? "#FFFFFF" : colors.mutedForeground }]}>{item.label}</Text>
                  <View style={[styles.chipBadge, { backgroundColor: active ? "rgba(255,255,255,0.25)" : colors.muted }]}>
                    <Text style={[styles.chipBadgeText, { color: active ? "#FFF" : colors.mutedForeground }]}>{count}</Text>
                  </View>
                </TouchableOpacity>
              );
            }}
            style={styles.chips}
          />

          <FlatList
            data={listFiltered}
            keyExtractor={(t) => t.id}
            contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: bottomPad + TAB_BAR_H + 16 }}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => <TaskRow task={item} />}
            ListEmptyComponent={() => (
              <View style={styles.empty}>
                <Feather name="check-circle" size={40} color={colors.mutedForeground} style={{ opacity: 0.3 }} />
                <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No tasks found</Text>
                <Text style={[styles.emptyDesc,  { color: colors.mutedForeground }]}>
                  {search ? "Try a different search" : "Tap + to create your first task"}
                </Text>
              </View>
            )}
          />
        </>
      ) : (
        /* ── Kanban Board ── */
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.board, { paddingBottom: bottomPad + TAB_BAR_H + 8 }]}
          style={{ flex: 1 }}
        >
          {kanbanCols.map((col) => (
            <View key={col.id} style={[styles.column, { width: COLUMN_W }]}>
              {/* Column header */}
              <View style={[styles.colHeader, { backgroundColor: col.bg }]}>
                <View style={[styles.colDot, { backgroundColor: col.dot }]} />
                <Text style={[styles.colLabel, { color: col.color }]}>{col.label}</Text>
                <View style={[styles.colCount, { backgroundColor: col.color }]}>
                  <Text style={styles.colCountText}>{col.tasks.length}</Text>
                </View>
              </View>

              {/* Task cards */}
              <ScrollView
                nestedScrollEnabled
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.colCards}
              >
                {col.tasks.length === 0 ? (
                  <View style={[styles.colEmpty, { backgroundColor: colors.muted }]}>
                    <Feather name="inbox" size={18} color={colors.mutedForeground} style={{ opacity: 0.4 }} />
                    <Text style={[styles.colEmptyText, { color: colors.mutedForeground }]}>Nothing here</Text>
                  </View>
                ) : (
                  col.tasks.map((task) => <KanbanCard key={task.id} task={task} />)
                )}

                {/* Quick-add hint */}
                <TouchableOpacity
                  style={[styles.colAdd, { borderColor: col.dot + "66" }]}
                  onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push("/create-task"); }}
                >
                  <Feather name="plus" size={13} color={col.color} />
                  <Text style={[styles.colAddText, { color: col.color }]}>Add task</Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container:  { flex: 1 },
  header: {
    flexDirection: "row", justifyContent: "space-between",
    alignItems: "center", paddingHorizontal: 20, paddingBottom: 10,
  },
  titleRow:   { flexDirection: "row", alignItems: "center", gap: 12, flex: 1 },
  title:      { fontSize: 22, fontFamily: "Inter_700Bold" },
  subtitle:   { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 1 },
  headerRight:{ flexDirection: "row", alignItems: "center", gap: 8 },
  toggle:     { flexDirection: "row", borderRadius: 10, padding: 3, gap: 2 },
  toggleBtn:  { width: 32, height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  addBtn:     { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  searchWrap: { paddingHorizontal: 20, marginBottom: 6 },
  chips:      { flexGrow: 0, marginBottom: 4 },
  chipsContent:{ paddingHorizontal: 20, gap: 8, paddingVertical: 4 },
  chip:       { flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1 },
  chipText:   { fontSize: 13, fontFamily: "Inter_500Medium" },
  chipBadge:  { borderRadius: 10, paddingHorizontal: 5, paddingVertical: 1, minWidth: 18, alignItems: "center" },
  chipBadgeText:{ fontSize: 10, fontFamily: "Inter_700Bold" },
  empty:      { alignItems: "center", paddingTop: 60, gap: 10 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  emptyDesc:  { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },

  /* Board */
  board:      { paddingHorizontal: 14, paddingTop: 8, gap: 10, flexDirection: "row", alignItems: "flex-start" },
  column:     { borderRadius: 16, overflow: "hidden" },
  colHeader:  { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14, paddingVertical: 12 },
  colDot:     { width: 8, height: 8, borderRadius: 4 },
  colLabel:   { flex: 1, fontSize: 13, fontFamily: "Inter_700Bold" },
  colCount:   { borderRadius: 10, paddingHorizontal: 7, paddingVertical: 2, minWidth: 22, alignItems: "center" },
  colCountText:{ color: "#FFF", fontSize: 10, fontFamily: "Inter_700Bold" },
  colCards:   { gap: 8, paddingHorizontal: 10, paddingTop: 8, paddingBottom: 10 },
  colEmpty:   { borderRadius: 12, padding: 18, alignItems: "center", gap: 6 },
  colEmptyText:{ fontSize: 12, fontFamily: "Inter_400Regular" },
  colAdd: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 6, borderRadius: 10, borderWidth: 1.5, borderStyle: "dashed",
    paddingVertical: 10, marginTop: 4,
  },
  colAddText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
});
