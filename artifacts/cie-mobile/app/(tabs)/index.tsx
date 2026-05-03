import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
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

  const firstName = user.name?.split(" ")[0] ?? "there";

  const featuredTasks = useMemo(
    () => tasks.filter((t) => t.status === "in_progress" || t.status === "accepted"),
    [tasks]
  );

  const filteredToday = useMemo(() => {
    if (!search) return todayTasks;
    return todayTasks.filter((t) => t.title.toLowerCase().includes(search.toLowerCase()));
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
      <View style={styles.topBrand}>
        <View style={styles.brandMark}>
          <View style={[styles.brandBar, { backgroundColor: "#38BDF8" }]} />
          <View style={[styles.brandBar, { backgroundColor: "#F59E0B" }]} />
        </View>
        <Text style={[styles.brandText, { color: colors.foreground }]}>Capi Creative</Text>
      </View>

      <View style={styles.heroWrap}>
        <View style={[styles.cardMock, styles.leftCard, { backgroundColor: colors.secondary, borderColor: colors.border }]}> 
          <Text style={[styles.heroHello, { color: colors.foreground }]}>Hello,</Text>
          <Text style={[styles.heroCount, { color: colors.foreground }]}>{totalCount} Tasks today</Text>
          <View style={[styles.mockSearch, { backgroundColor: colors.card, borderColor: colors.border }]}> 
            <Feather name="search" size={14} color={colors.mutedForeground} />
            <Text style={[styles.mockSearchText, { color: colors.mutedForeground }]}>Search</Text>
          </View>
          <Text style={[styles.sectionLabel, { color: colors.foreground }]}>Tasks</Text>
          {featuredTasks.length > 0 ? (
            <View style={[styles.featuredMiniCard, { backgroundColor: colors.primary }]}> 
              <View style={styles.badgeRow}>
                <View style={styles.smallBadge}><Text style={styles.smallBadgeText}>3 days left</Text></View>
                <Feather name="more-horizontal" size={16} color="#FFF" />
              </View>
              <Text style={styles.featuredMiniTitle}>Create dashboard</Text>
              <View style={styles.avatarsRow}>
                <View style={styles.avatarGroup}>
                  <View style={[styles.avatarDot, { backgroundColor: "#FCA5A5" }]} />
                  <View style={[styles.avatarDot, { backgroundColor: "#FCD34D", marginLeft: -6 }]} />
                  <View style={[styles.avatarDot, { backgroundColor: "#93C5FD", marginLeft: -6 }]} />
                </View>
                <View style={styles.priorityPill}><Text style={styles.priorityPillText}>High</Text></View>
              </View>
            </View>
          ) : null}
          <Text style={[styles.seeMore, { color: colors.mutedForeground }]}>See more</Text>

          <Text style={[styles.subSectionTitle, { color: colors.foreground }]}>Today&apos;s tasks</Text>
          <View style={[styles.whiteTaskCard, { backgroundColor: colors.card, borderColor: colors.border }]}> 
            <Text style={[styles.whiteTaskTitle, { color: colors.foreground }]}>Landing page</Text>
            <View style={styles.whiteTaskMeta}><View style={styles.metaBadge}><Text style={styles.metaBadgeText}>High</Text></View><Text style={[styles.whiteTaskSub, { color: colors.mutedForeground }]}>2 attachments</Text></View>
          </View>
          <View style={[styles.whiteTaskCard, { backgroundColor: colors.card, borderColor: colors.border }]}> 
            <Text style={[styles.whiteTaskTitle, { color: colors.foreground }]}>1 shot dribbble</Text>
            <View style={styles.whiteTaskMeta}><View style={[styles.metaBadge, { backgroundColor: "#FEF3C7" }]}><Text style={[styles.metaBadgeText, { color: "#B45309" }]}>Medium</Text></View><Text style={[styles.whiteTaskSub, { color: colors.mutedForeground }]}>1 attachments</Text></View>
          </View>
        </View>

        <View style={[styles.centerCard, { backgroundColor: colors.card, borderColor: colors.border }]}> 
          <View style={styles.centerTopWave}>
            <View style={[styles.miniChart, { backgroundColor: colors.card, borderColor: colors.border }]}> 
              <View style={[styles.chartBar, { height: 12, backgroundColor: "#FACC15" }]} />
              <View style={[styles.chartBar, { height: 18, backgroundColor: "#FACC15" }]} />
              <View style={[styles.chartBar, { height: 26, backgroundColor: "#A855F7" }]} />
              <View style={[styles.chartBar, { height: 20, backgroundColor: "#A855F7" }]} />
              <View style={[styles.chartBar, { height: 30, backgroundColor: "#A855F7" }]} />
            </View>
            <View style={styles.heroPerson}>
              <View style={[styles.head, { backgroundColor: "#FDE68A" }]} />
              <View style={[styles.arm, styles.armLeft, { backgroundColor: "#F9A8D4" }]} />
              <View style={[styles.arm, styles.armRight, { backgroundColor: "#E879F9" }]} />
              <View style={[styles.body, { backgroundColor: "#FACC15" }]} />
              <View style={[styles.leg, styles.legLeft, { backgroundColor: "#8B5CF6" }]} />
              <View style={[styles.leg, styles.legRight, { backgroundColor: "#8B5CF6" }]} />
              <View style={[styles.shoe, styles.shoeLeft, { backgroundColor: "#34D399" }]} />
              <View style={[styles.shoe, styles.shoeRight, { backgroundColor: "#34D399" }]} />
            </View>
          </View>
          <Text style={[styles.heroCenterTitle, { color: colors.foreground }]}>UNLEASH YOUR</Text>
          <View style={styles.heroCenterLine}>
            <View style={[styles.heroHighlight, { backgroundColor: "#FACC15" }]}><Text style={styles.heroHighlightText}>PRODUCTIVITY</Text></View>
            <Text style={[styles.heroCenterTitle, { color: colors.foreground }]}> POTENTIAL</Text>
          </View>
          <TouchableOpacity style={[styles.startBtn, { backgroundColor: "#F87171" }]}>
            <Text style={styles.startBtnText}>Let&apos;s start</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.cardMock, styles.rightCard, { backgroundColor: colors.secondary, borderColor: colors.border }]}> 
          <View style={styles.createHeader}><View style={styles.backCircle}><Feather name="arrow-left" size={14} color={colors.foreground} /></View><Text style={[styles.createTitle, { color: colors.foreground }]}>Create new task</Text></View>
          <View style={styles.dateRow}><View style={[styles.datePill, { backgroundColor: "#FB7185" }]}><Text style={styles.datePillText}>10</Text><Text style={styles.datePillSmall}>Mon</Text></View><Text style={[styles.dateNum, { color: colors.foreground }]}>11</Text><Text style={[styles.dateNum, { color: colors.foreground }]}>12</Text><Text style={[styles.dateNum, { color: colors.foreground }]}>13</Text><Text style={[styles.dateNum, { color: colors.foreground }]}>14</Text><Text style={[styles.dateNum, { color: colors.foreground }]}>15</Text><Text style={[styles.dateNum, { color: colors.foreground }]}>16</Text></View>
          <View style={[styles.formLine, { backgroundColor: colors.card, borderColor: colors.border }]} />
          <View style={styles.priorityRow}><View style={styles.priorityChipRed}><Text style={styles.priorityChipText}>High</Text></View><View style={styles.priorityChipYellow}><Text style={styles.priorityChipTextDark}>Medium</Text></View><View style={styles.priorityChipGreen}><Text style={styles.priorityChipTextDark}>Low</Text></View></View>
          <View style={[styles.formLine, { backgroundColor: colors.card, borderColor: colors.border, marginTop: 12 }]} />
          <TouchableOpacity style={[styles.createBtn, { backgroundColor: "#F87171" }]}><Text style={styles.createBtnText}>Create task</Text></TouchableOpacity>
        </View>
      </View>

      <View style={{ paddingHorizontal: 20, marginTop: 18 }}>
        <View style={{ flex: 1 }}>
          <SearchBar value={search} onChangeText={setSearch} placeholder="Search tasks..." />
        </View>
      </View>

      {featuredTasks.length > 0 && (
        <>
          <View style={[styles.sectionHeader, { paddingHorizontal: 20 }]}> 
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Tasks</Text>
            <TouchableOpacity style={styles.seeMoreBtn} onPress={() => router.push("/(tabs)/tasks")}> 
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

      <View style={[styles.sectionHeader, { paddingHorizontal: 20, marginTop: 10 }]}> 
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{search ? "Search Results" : "Today's tasks"}</Text>
        <View style={[styles.countBadge, { backgroundColor: colors.secondary }]}><Text style={[styles.countBadgeText, { color: colors.primary }]}>{filteredToday.length}</Text></View>
      </View>

      <View style={{ paddingHorizontal: 20 }}>
        {filteredToday.length === 0 ? (
          <View style={[styles.emptyState, { backgroundColor: colors.card, borderColor: colors.border }]}> 
            <Feather name="sun" size={28} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>{search ? "No matches" : "All caught up!"}</Text>
            <Text style={[styles.emptyDesc, { color: colors.mutedForeground }]}>{search ? "Try a different search term" : "No tasks due today"}</Text>
          </View>
        ) : (
          filteredToday.map((task) => <TaskRow key={task.id} task={task} />)
        )}
      </View>

      {!search && (
        <>
          <View style={[styles.sectionHeader, { paddingHorizontal: 20, marginTop: 10 }]}> 
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Upcoming</Text>
            <TouchableOpacity onPress={() => router.push("/(tabs)/tasks")}><Text style={[styles.seeMoreText, { color: colors.primary }]}>All tasks</Text></TouchableOpacity>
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
  topBrand: { flexDirection: "row", alignItems: "center", paddingHorizontal: 20, marginBottom: 12, gap: 10 },
  brandMark: { flexDirection: "row", gap: 4, alignItems: "center" },
  brandBar: { width: 5, height: 20, borderRadius: 3 },
  brandText: { fontSize: 20, fontFamily: "Inter_700Bold", lineHeight: 22 },
  heroWrap: { position: "relative", height: 520, marginTop: 6 },
  cardMock: { position: "absolute", width: 260, borderRadius: 28, borderWidth: 1, padding: 18, transform: [{ rotate: "-12deg" }] },
  leftCard: { left: -38, top: 64, height: 360 },
  rightCard: { right: -36, top: 44, height: 400, transform: [{ rotate: "13deg" }] },
  centerCard: { position: "absolute", left: "50%", marginLeft: -120, top: 6, width: 240, height: 520, borderRadius: 28, borderWidth: 1, paddingHorizontal: 16, paddingTop: 14, alignItems: "center" },
  heroHello: { fontSize: 18, fontFamily: "Inter_400Regular" },
  heroCount: { fontSize: 22, fontFamily: "Inter_700Bold", marginTop: 2, marginBottom: 12 },
  mockSearch: { flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 16, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10, marginBottom: 12 },
  mockSearchText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  sectionLabel: { fontSize: 12, fontFamily: "Inter_700Bold", marginBottom: 8 },
  featuredMiniCard: { borderRadius: 16, padding: 12, gap: 10 },
  badgeRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  smallBadge: { backgroundColor: "#FFF", borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4 },
  smallBadgeText: { color: "#111827", fontSize: 10, fontFamily: "Inter_600SemiBold" },
  featuredMiniTitle: { color: "#FFF", fontSize: 16, fontFamily: "Inter_700Bold" },
  avatarsRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  avatarGroup: { flexDirection: "row" },
  avatarDot: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: "#FFF" },
  priorityPill: { backgroundColor: "#FB7185", borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4 },
  priorityPillText: { color: "#FFF", fontSize: 10, fontFamily: "Inter_700Bold" },
  seeMore: { marginTop: 8, fontSize: 12, fontFamily: "Inter_500Medium" },
  subSectionTitle: { fontSize: 13, fontFamily: "Inter_700Bold", marginTop: 14, marginBottom: 8 },
  whiteTaskCard: { borderRadius: 18, borderWidth: 1, padding: 14, marginBottom: 10 },
  whiteTaskTitle: { fontSize: 16, fontFamily: "Inter_700Bold", marginBottom: 8 },
  whiteTaskMeta: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  whiteTaskSub: { fontSize: 12, fontFamily: "Inter_400Regular" },
  metaBadge: { backgroundColor: "#FEE2E2", borderRadius: 12, paddingHorizontal: 8, paddingVertical: 3 },
  metaBadgeText: { color: "#DC2626", fontSize: 10, fontFamily: "Inter_700Bold" },
  centerTopWave: { flex: 1, width: "100%", borderRadius: 24, backgroundColor: "#F8F3E6", borderWidth: 1, borderColor: "#E7E5E4", overflow: "hidden", alignItems: "center", justifyContent: "center", marginBottom: 14 },
  miniChart: { position: "absolute", left: 18, top: 28, width: 76, height: 52, borderRadius: 6, borderWidth: 2, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-around", paddingBottom: 8 },
  chartBar: { width: 10, borderRadius: 2 },
  heroPerson: { position: "relative", width: 160, height: 250 },
  head: { position: "absolute", top: 8, left: 62, width: 22, height: 22, borderRadius: 11 },
  body: { position: "absolute", top: 40, left: 40, width: 82, height: 72, borderRadius: 18 },
  arm: { position: "absolute", width: 18, height: 86, borderRadius: 10 },
  armLeft: { top: 28, left: 24, transform: [{ rotate: "-8deg" }] },
  armRight: { top: 32, right: 24, transform: [{ rotate: "22deg" }] },
  leg: { position: "absolute", width: 22, height: 110, borderRadius: 12 },
  legLeft: { top: 110, left: 52, transform: [{ rotate: "16deg" }] },
  legRight: { top: 110, left: 96, transform: [{ rotate: "-10deg" }] },
  shoe: { position: "absolute", width: 42, height: 18, borderRadius: 10 },
  shoeLeft: { top: 202, left: 38, transform: [{ rotate: "-18deg" }] },
  shoeRight: { top: 195, left: 106, transform: [{ rotate: "16deg" }] },
  heroCenterTitle: { fontSize: 18, fontFamily: "Inter_700Bold", letterSpacing: 0.4 },
  heroCenterLine: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", justifyContent: "center", marginTop: 8 },
  heroHighlight: { paddingHorizontal: 8, paddingVertical: 4, marginRight: 4 },
  heroHighlightText: { color: "#111827", fontSize: 16, fontFamily: "Inter_700Bold" },
  startBtn: { width: "100%", borderRadius: 14, paddingVertical: 14, alignItems: "center", position: "absolute", bottom: 18, left: 16, right: 16 },
  startBtnText: { color: "#FFF", fontSize: 14, fontFamily: "Inter_700Bold" },
  createHeader: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 14 },
  backCircle: { width: 28, height: 28, borderRadius: 14, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  createTitle: { fontSize: 14, fontFamily: "Inter_700Bold" },
  dateRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 18 },
  datePill: { width: 34, height: 48, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  datePillText: { color: "#FFF", fontSize: 12, fontFamily: "Inter_700Bold" },
  datePillSmall: { color: "#FFF", fontSize: 8, fontFamily: "Inter_500Medium" },
  dateNum: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  formLine: { height: 40, borderRadius: 10, borderWidth: 1, marginBottom: 10 },
  priorityRow: { flexDirection: "row", gap: 8, marginBottom: 10 },
  priorityChipRed: { backgroundColor: "#FCA5A5", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  priorityChipYellow: { backgroundColor: "#FCD34D", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  priorityChipGreen: { backgroundColor: "#86EFAC", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  priorityChipText: { color: "#7F1D1D", fontSize: 10, fontFamily: "Inter_700Bold" },
  priorityChipTextDark: { color: "#111827", fontSize: 10, fontFamily: "Inter_700Bold" },
  createBtn: { borderRadius: 14, paddingVertical: 14, alignItems: "center", marginTop: 8 },
  createBtnText: { color: "#FFF", fontSize: 14, fontFamily: "Inter_700Bold" },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_700Bold" },
  seeMoreBtn: { flexDirection: "row", alignItems: "center", gap: 2 },
  seeMoreText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  countBadge: { borderRadius: 12, paddingHorizontal: 10, paddingVertical: 2 },
  countBadgeText: { fontSize: 12, fontFamily: "Inter_700Bold" },
  emptyState: { borderRadius: 16, padding: 24, alignItems: "center", gap: 8, borderWidth: 1 },
  emptyTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  emptyDesc: { fontSize: 13, fontFamily: "Inter_400Regular" },
});