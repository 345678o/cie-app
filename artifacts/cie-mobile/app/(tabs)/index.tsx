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
import { useTaskContext } from "@/context/TaskContext";
import { useColors } from "@/hooks/useColors";

const TAB_BAR_HEIGHT = 60;

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const [search, setSearch] = useState("");
  const { tasks, todayTasks } = useTaskContext();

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

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{
        paddingTop: topPad + 8,
        paddingBottom: bottomPad + TAB_BAR_HEIGHT + 20,
      }}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <HamburgerButton />
          <View>
            <Text style={[styles.dateText, { color: colors.mutedForeground }]}>
              {dayName}, {dateStr}
            </Text>
            <Text style={[styles.greeting, { color: colors.foreground }]}>
              Hello, CIE Team 👋
            </Text>
          </View>
        </View>
        <TouchableOpacity
          style={[styles.iconBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
        >
          <Feather name="bell" size={18} color={colors.foreground} />
        </TouchableOpacity>
      </View>

      {/* Summary chips */}
      <View style={styles.summaryRow}>
        <View style={[styles.summaryChip, { backgroundColor: colors.secondary }]}>
          <Text style={[styles.summaryNum, { color: colors.primary }]}>{tasks.length}</Text>
          <Text style={[styles.summaryLabel, { color: colors.primary }]}>Total</Text>
        </View>
        <View style={[styles.summaryChip, { backgroundColor: colors.highBg }]}>
          <Text style={[styles.summaryNum, { color: colors.high }]}>
            {tasks.filter((t) => t.priority === "high" && t.status !== "completed").length}
          </Text>
          <Text style={[styles.summaryLabel, { color: colors.high }]}>High</Text>
        </View>
        <View style={[styles.summaryChip, { backgroundColor: colors.mediumBg }]}>
          <Text style={[styles.summaryNum, { color: colors.medium }]}>
            {tasks.filter((t) => t.status === "in_progress").length}
          </Text>
          <Text style={[styles.summaryLabel, { color: colors.medium }]}>Active</Text>
        </View>
        <View style={[styles.summaryChip, { backgroundColor: colors.lowBg }]}>
          <Text style={[styles.summaryNum, { color: colors.low }]}>
            {tasks.filter((t) => t.status === "completed" || t.status === "approved").length}
          </Text>
          <Text style={[styles.summaryLabel, { color: colors.low }]}>Done</Text>
        </View>
      </View>

      {/* Search + Add */}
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

      {/* Active Tasks label */}
      {featuredTasks.length > 0 && (
        <View style={[styles.sectionHeader, { paddingHorizontal: 20 }]}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Active Tasks</Text>
          <TouchableOpacity onPress={() => router.push("/(tabs)/tasks")}>
            <Text style={[styles.sectionLink, { color: colors.primary }]}>See all</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Featured task cards — horizontal */}
      {featuredTasks.length > 0 && (
        <FlatList
          horizontal
          data={featuredTasks}
          keyExtractor={(t) => t.id}
          contentContainerStyle={{ paddingHorizontal: 20, gap: 12, paddingBottom: 4 }}
          showsHorizontalScrollIndicator={false}
          scrollEnabled={featuredTasks.length > 1}
          renderItem={({ item }) => (
            <View style={{ width: 270 }}>
              <FeaturedTaskCard task={item} />
            </View>
          )}
        />
      )}

      {/* Today's Tasks */}
      <View style={[styles.sectionHeader, { paddingHorizontal: 20, marginTop: 8 }]}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
          {search ? "Search Results" : "Today's Tasks"}
        </Text>
        <Text style={[styles.sectionCount, { color: colors.mutedForeground }]}>
          {filteredToday.length}
        </Text>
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

      {/* Upcoming */}
      {!search && (
        <>
          <View style={[styles.sectionHeader, { paddingHorizontal: 20, marginTop: 8 }]}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Upcoming</Text>
            <TouchableOpacity onPress={() => router.push("/(tabs)/tasks")}>
              <Text style={[styles.sectionLink, { color: colors.primary }]}>All tasks</Text>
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
              .map((task) => (
                <TaskRow key={task.id} task={task} />
              ))}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  dateText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginBottom: 2,
  },
  greeting: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  summaryRow: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  summaryChip: {
    flex: 1,
    borderRadius: 14,
    padding: 10,
    alignItems: "center",
  },
  summaryNum: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
  },
  summaryLabel: {
    fontSize: 10,
    fontFamily: "Inter_500Medium",
    marginTop: 1,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 18,
  },
  addBtn: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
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
  sectionLink: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  sectionCount: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  emptyState: {
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
  },
  emptyTitle: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  emptyDesc: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
});
