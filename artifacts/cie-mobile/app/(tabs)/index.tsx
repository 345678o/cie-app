import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  FlatList,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FeaturedTaskCard } from "@/components/FeaturedTaskCard";
import { HamburgerButton } from "@/components/HamburgerButton";
import { SearchBar } from "@/components/SearchBar";
import { TaskRow } from "@/components/TaskRow";
import { useNotifications } from "@/context/NotificationContext";
import { useTaskContext } from "@/context/TaskContext";
import { useUser } from "@/context/UserContext";
import { useColors } from "@/hooks/useColors";

const TAB_BAR_HEIGHT = 60;

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const [search, setSearch] = useState("");
  const { tasks, todayTasks } = useTaskContext();
  const { user } = useUser();
  const { unreadCount } = useNotifications();

  const firstName = user.name?.split(" ")[0] ?? "there";

  const featuredTasks = useMemo(
    () => tasks.filter((t) => t.status === "in_progress" || t.status === "accepted"),
    [tasks]
  );

  const filteredToday = useMemo(() => {
    if (!search) return todayTasks;
    return todayTasks.filter((t) =>
      t.title.toLowerCase().includes(search.toLowerCase())
    );
  }, [todayTasks, search]);

  const today = new Date();
  const dayName = today.toLocaleDateString("en-US", { weekday: "long" });
  const dateStr = today.toLocaleDateString("en-US", { month: "long", day: "numeric" });

  const totalCount = tasks.length;
  const doneCount = tasks.filter((t) => t.status === "completed" || t.status === "approved").length;
  const highCount = tasks.filter((t) => t.priority === "high" && t.status !== "completed").length;
  const activeCount = tasks.filter((t) => t.status === "in_progress").length;

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{
        paddingTop: topPad + 8,
        paddingBottom: bottomPad + TAB_BAR_HEIGHT + 24,
      }}
      showsVerticalScrollIndicator={false}
    >
      {/* ── Header ── */}
      <View style={styles.headerRow}>
        <HamburgerButton />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={[styles.dateLine, { color: colors.mutedForeground }]}>
            {dayName}, {dateStr}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.notifBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); router.push("/notifications" as any); }}
        >
          <Feather name="bell" size={18} color={colors.foreground} />
          {unreadCount > 0 && (
            <View style={[styles.notifBadge, { backgroundColor: colors.primary }]}>
              <Text style={styles.notifBadgeText}>{unreadCount > 9 ? "9+" : unreadCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* ── Bold greeting ── */}
      <View style={styles.greetingBlock}>
        <Text style={[styles.greetingHello, { color: colors.foreground }]}>
          Hello, {firstName}! 👋
        </Text>
        <View style={styles.greetingTaskRow}>
          <Text style={[styles.greetingCount, { color: colors.primary }]}>{totalCount}</Text>
          <Text style={[styles.greetingTaskLabel, { color: colors.foreground }]}> Tasks today</Text>
        </View>
      </View>

      {/* ── Stats row ── */}
      <View style={styles.statsRow}>
        <View style={[styles.statCard, { backgroundColor: colors.primary }]}>
          <Text style={styles.statNum}>{activeCount}</Text>
          <Text style={styles.statLabel}>Active</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: "#FEE2E2" }]}>
          <Text style={[styles.statNum, { color: "#DC2626" }]}>{highCount}</Text>
          <Text style={[styles.statLabel, { color: "#DC2626" }]}>High</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: "#DCFCE7" }]}>
          <Text style={[styles.statNum, { color: "#15803D" }]}>{doneCount}</Text>
          <Text style={[styles.statLabel, { color: "#15803D" }]}>Done</Text>
        </View>
        <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1 }]}>
          <Text style={[styles.statNum, { color: colors.foreground }]}>{totalCount}</Text>
          <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>Total</Text>
        </View>
      </View>

      {/* ── Search + Add ── */}
      <View style={[styles.searchRow, { paddingHorizontal: 20 }]}>
        <View style={{ flex: 1 }}>
          <SearchBar value={search} onChangeText={setSearch} placeholder="Search tasks..." />
        </View>
        <TouchableOpacity
          style={[styles.addBtn, { backgroundColor: colors.primary }]}
          activeOpacity={0.85}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            router.push("/create-task");
          }}
        >
          <Feather name="plus" size={20} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {/* ── Active Tasks (featured cards) ── */}
      {featuredTasks.length > 0 && (
        <>
          <View style={[styles.sectionHeader, { paddingHorizontal: 20 }]}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Tasks</Text>
            <TouchableOpacity
              style={styles.seeMoreBtn}
              onPress={() => router.push("/(tabs)/tasks")}
            >
              <Text style={[styles.seeMoreText, { color: colors.primary }]}>See more</Text>
              <Feather name="chevron-right" size={14} color={colors.primary} />
            </TouchableOpacity>
          </View>

          <FlatList
            horizontal
            data={featuredTasks}
            keyExtractor={(t) => t.id}
            contentContainerStyle={{ paddingHorizontal: 20, gap: 12, paddingBottom: 4 }}
            showsHorizontalScrollIndicator={false}
            scrollEnabled={featuredTasks.length > 1}
            renderItem={({ item, index }) => (
              <View style={{ width: 280 }}>
                <FeaturedTaskCard task={item} colorIndex={index} />
              </View>
            )}
          />
        </>
      )}

      {/* ── Today's Tasks ── */}
      <View style={[styles.sectionHeader, { paddingHorizontal: 20, marginTop: 10 }]}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
          {search ? "Search Results" : "Today's tasks"}
        </Text>
        <View style={[styles.countBadge, { backgroundColor: colors.secondary }]}>
          <Text style={[styles.countBadgeText, { color: colors.primary }]}>{filteredToday.length}</Text>
        </View>
      </View>

      <View style={{ paddingHorizontal: 20 }}>
        {filteredToday.length === 0 ? (
          <View style={[styles.emptyState, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="sun" size={28} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              {search ? "No matches" : "All caught up!"}
            </Text>
            <Text style={[styles.emptyDesc, { color: colors.mutedForeground }]}>
              {search ? "Try a different search term" : "No tasks due today"}
            </Text>
          </View>
        ) : (
          filteredToday.map((task) => <TaskRow key={task.id} task={task} />)
        )}
      </View>

      {/* ── Upcoming ── */}
      {!search && (
        <>
          <View style={[styles.sectionHeader, { paddingHorizontal: 20, marginTop: 10 }]}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Upcoming</Text>
            <TouchableOpacity onPress={() => router.push("/(tabs)/tasks")}>
              <Text style={[styles.seeMoreText, { color: colors.primary }]}>All tasks</Text>
            </TouchableOpacity>
          </View>
          <View style={{ paddingHorizontal: 20 }}>
            {tasks
              .filter((t) => {
                const d = new Date(t.deadline);
                const now = new Date();
                now.setHours(0, 0, 0, 0);
                d.setHours(0, 0, 0, 0);
                return d > now;
              })
              .slice(0, 3)
              .map((task) => <TaskRow key={task.id} task={task} />)}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    marginBottom: 4,
  },
  dateLine: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  notifBtn: {
    width: 40, height: 40, borderRadius: 12,
    alignItems: "center", justifyContent: "center", borderWidth: 1,
  },
  notifBadge: {
    position: "absolute", top: -4, right: -4,
    minWidth: 16, height: 16, borderRadius: 8,
    alignItems: "center", justifyContent: "center", paddingHorizontal: 3,
  },
  notifBadgeText: {
    color: "#FFFFFF", fontSize: 9, fontFamily: "Inter_700Bold",
  },
  greetingBlock: {
    paddingHorizontal: 20,
    marginBottom: 20,
    marginTop: 6,
  },
  greetingHello: {
    fontSize: 22,
    fontFamily: "Inter_500Medium",
    marginBottom: 2,
  },
  greetingTaskRow: {
    flexDirection: "row",
    alignItems: "baseline",
  },
  greetingCount: {
    fontSize: 42,
    fontFamily: "Inter_700Bold",
    lineHeight: 50,
  },
  greetingTaskLabel: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    lineHeight: 50,
  },
  statsRow: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  statCard: {
    flex: 1, borderRadius: 16, padding: 12, alignItems: "center",
  },
  statNum: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    color: "#FFF",
  },
  statLabel: {
    fontSize: 10,
    fontFamily: "Inter_500Medium",
    color: "rgba(255,255,255,0.85)",
    marginTop: 2,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 18,
  },
  addBtn: {
    width: 46, height: 46, borderRadius: 14,
    alignItems: "center", justifyContent: "center", flexShrink: 0,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
  },
  seeMoreBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  seeMoreText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  countBadge: {
    borderRadius: 12, paddingHorizontal: 10, paddingVertical: 2,
  },
  countBadgeText: {
    fontSize: 12,
    fontFamily: "Inter_700Bold",
  },
  emptyState: {
    borderRadius: 16, padding: 24,
    alignItems: "center", gap: 8, borderWidth: 1,
  },
  emptyTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  emptyDesc:  { fontSize: 13, fontFamily: "Inter_400Regular" },
});
