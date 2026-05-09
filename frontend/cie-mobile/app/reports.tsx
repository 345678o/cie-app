import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HamburgerButton } from "@/components/HamburgerButton";
import { useUser } from "@/context/UserContext";
import { useColors } from "@/hooks/useColors";

type Period = "This Week" | "This Month" | "This Semester";

const PERIODS: Period[] = ["This Week", "This Month", "This Semester"];

const REPORT_DATA: Record<Period, {
  tasks: { completed: number; total: number; byDept: { dept: string; done: number; total: number }[] };
  members: { active: number; total: number; top: { name: string; tasks: number; dept: string }[] };
  announcements: number;
  events: number;
}> = {
  "This Week": {
    tasks: {
      completed: 8, total: 14,
      byDept: [
        { dept: "Technical",      done: 3, total: 5 },
        { dept: "Graphic Design", done: 2, total: 3 },
        { dept: "Content",        done: 1, total: 2 },
        { dept: "Operations",     done: 2, total: 4 },
      ],
    },
    members: {
      active: 18, total: 42,
      top: [
        { name: "Sneha Patel",  tasks: 4, dept: "Technical" },
        { name: "Jordan Lee",   tasks: 3, dept: "Graphic Design" },
        { name: "Casey Wong",   tasks: 3, dept: "Technical" },
      ],
    },
    announcements: 2,
    events: 1,
  },
  "This Month": {
    tasks: {
      completed: 31, total: 52,
      byDept: [
        { dept: "Technical",      done: 12, total: 18 },
        { dept: "Graphic Design", done: 8,  total: 12 },
        { dept: "Content",        done: 5,  total: 9 },
        { dept: "Operations",     done: 6,  total: 13 },
      ],
    },
    members: {
      active: 34, total: 42,
      top: [
        { name: "Sneha Patel",  tasks: 14, dept: "Technical" },
        { name: "Arjun Kapoor", tasks: 11, dept: "Operations" },
        { name: "Jordan Lee",   tasks: 10, dept: "Graphic Design" },
      ],
    },
    announcements: 8,
    events: 3,
  },
  "This Semester": {
    tasks: {
      completed: 118, total: 176,
      byDept: [
        { dept: "Technical",      done: 45, total: 62 },
        { dept: "Graphic Design", done: 28, total: 38 },
        { dept: "Content",        done: 22, total: 35 },
        { dept: "Operations",     done: 23, total: 41 },
      ],
    },
    members: {
      active: 42, total: 42,
      top: [
        { name: "Sneha Patel",  tasks: 48, dept: "Technical" },
        { name: "Arjun Kapoor", tasks: 39, dept: "Operations" },
        { name: "Casey Wong",   tasks: 35, dept: "Technical" },
      ],
    },
    announcements: 24,
    events: 9,
  },
};

const MEDAL_COLORS = ["#F59E0B", "#9CA3AF", "#B45309"];
const MEDAL_ICONS: React.ComponentProps<typeof Feather>["name"][] = ["award", "award", "award"];

export default function ReportsScreen() {
  const colors = useColors();
  const { user, isAdmin } = useUser();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const [period, setPeriod] = useState<Period>("This Month");

  const data = REPORT_DATA[period];
  const taskRate = Math.round((data.tasks.completed / data.tasks.total) * 100);
  const activeRate = Math.round((data.members.active / data.members.total) * 100);
  const maxDept = Math.max(...data.tasks.byDept.map((d) => d.total));

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: bottomPad + 32 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <View style={styles.titleRow}>
          <HamburgerButton />
          <View>
            <Text style={[styles.title, { color: colors.foreground }]}>Reports</Text>
            <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
              {isAdmin ? "Organisation overview" : `${user.department} department`}
            </Text>
          </View>
        </View>
      </View>

      {/* Period selector */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.periodRow}>
        {PERIODS.map((p) => {
          const active = period === p;
          return (
            <TouchableOpacity
              key={p}
              style={[styles.periodChip, { backgroundColor: active ? colors.primary : colors.card, borderColor: active ? colors.primary : colors.border }]}
              onPress={() => { Haptics.selectionAsync(); setPeriod(p); }}
            >
              <Text style={[styles.periodText, { color: active ? "#FFF" : colors.mutedForeground }]}>{p}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={styles.content}>
        {/* Summary strip */}
        <View style={styles.summaryRow}>
          {[
            { label: "Tasks Done",     value: `${data.tasks.completed}/${data.tasks.total}`, icon: "check-square" as const, bg: colors.secondary,  tc: colors.primary },
            { label: "Active Members", value: `${data.members.active}/${data.members.total}`, icon: "users" as const,        bg: colors.lowBg,      tc: colors.low    },
            { label: "Announcements",  value: data.announcements,                             icon: "bell" as const,          bg: "#EDE9FE",         tc: "#7C3AED"     },
            { label: "Events",         value: data.events,                                    icon: "calendar" as const,      bg: "#DBEAFE",         tc: "#1D4ED8"     },
          ].map((s) => (
            <View key={s.label} style={[styles.summaryCell, { backgroundColor: s.bg }]}>
              <Feather name={s.icon} size={14} color={s.tc} />
              <Text style={[styles.summaryVal, { color: s.tc }]}>{s.value}</Text>
              <Text style={[styles.summaryLabel, { color: s.tc, opacity: 0.75 }]}>{s.label}</Text>
            </View>
          ))}
        </View>

        {/* Task completion by dept */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.sectionHeader}>
            <Feather name="clipboard" size={15} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Task Completion</Text>
            <View style={[styles.rateBadge, { backgroundColor: colors.secondary }]}>
              <Text style={[styles.rateBadgeText, { color: colors.primary }]}>{taskRate}% overall</Text>
            </View>
          </View>
          {data.tasks.byDept.map((d) => {
            const pct = Math.round((d.done / d.total) * 100);
            const color = pct >= 70 ? colors.low : pct >= 40 ? colors.medium : colors.high;
            const bg    = pct >= 70 ? colors.lowBg : pct >= 40 ? colors.mediumBg : colors.highBg;
            return (
              <View key={d.dept} style={styles.deptRow}>
                <Text style={[styles.deptName, { color: colors.foreground }]} numberOfLines={1}>{d.dept}</Text>
                <View style={[styles.deptTrack, { backgroundColor: colors.muted }]}>
                  <View style={[styles.deptFill, { width: `${pct}%` as any, backgroundColor: color }]} />
                </View>
                <View style={[styles.deptChip, { backgroundColor: bg }]}>
                  <Text style={[styles.deptChipText, { color }]}>{d.done}/{d.total}</Text>
                </View>
              </View>
            );
          })}
        </View>

        {/* Top contributors */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.sectionHeader}>
            <Feather name="star" size={15} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Top Contributors</Text>
          </View>
          {data.members.top.map((m, i) => (
            <View key={m.name} style={[styles.topRow, { borderBottomColor: colors.border }]}>
              <View style={[styles.medalBadge, { backgroundColor: `${MEDAL_COLORS[i]}22` }]}>
                <Text style={[styles.medalNum, { color: MEDAL_COLORS[i] }]}>#{i + 1}</Text>
              </View>
              <View style={styles.topInfo}>
                <Text style={[styles.topName, { color: colors.foreground }]}>{m.name}</Text>
                <Text style={[styles.topDept, { color: colors.mutedForeground }]}>{m.dept}</Text>
              </View>
              <View style={[styles.tasksBadge, { backgroundColor: colors.secondary }]}>
                <Text style={[styles.tasksBadgeText, { color: colors.primary }]}>{m.tasks} tasks</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Member engagement */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.sectionHeader}>
            <Feather name="activity" size={15} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Member Engagement</Text>
          </View>
          <View style={styles.engRow}>
            <View style={[styles.engCircle, { borderColor: colors.primary }]}>
              <Text style={[styles.engPct, { color: colors.primary }]}>{activeRate}%</Text>
              <Text style={[styles.engLabel, { color: colors.mutedForeground }]}>active</Text>
            </View>
            <View style={styles.engStats}>
              <View style={styles.engStat}>
                <View style={[styles.engDot, { backgroundColor: colors.low }]} />
                <Text style={[styles.engStatLabel, { color: colors.mutedForeground }]}>Active members</Text>
                <Text style={[styles.engStatVal, { color: colors.foreground }]}>{data.members.active}</Text>
              </View>
              <View style={styles.engStat}>
                <View style={[styles.engDot, { backgroundColor: colors.muted }]} />
                <Text style={[styles.engStatLabel, { color: colors.mutedForeground }]}>Inactive</Text>
                <Text style={[styles.engStatVal, { color: colors.foreground }]}>{data.members.total - data.members.active}</Text>
              </View>
              <View style={styles.engStat}>
                <View style={[styles.engDot, { backgroundColor: colors.primary }]} />
                <Text style={[styles.engStatLabel, { color: colors.mutedForeground }]}>Total members</Text>
                <Text style={[styles.engStatVal, { color: colors.foreground }]}>{data.members.total}</Text>
              </View>
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingBottom: 14, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  title: { fontSize: 22, fontFamily: "Inter_700Bold" },
  subtitle: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  periodRow: { paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  periodChip: { borderRadius: 20, paddingHorizontal: 16, paddingVertical: 8, borderWidth: 1 },
  periodText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  content: { padding: 16, gap: 14 },
  summaryRow: { flexDirection: "row", gap: 8 },
  summaryCell: { flex: 1, borderRadius: 14, padding: 10, alignItems: "center", gap: 4 },
  summaryVal: { fontSize: 15, fontFamily: "Inter_700Bold" },
  summaryLabel: { fontSize: 9, fontFamily: "Inter_500Medium", textAlign: "center" },
  section: { borderRadius: 16, padding: 14, borderWidth: 1, gap: 12 },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  sectionTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", flex: 1 },
  rateBadge: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  rateBadgeText: { fontSize: 11, fontFamily: "Inter_700Bold" },
  deptRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  deptName: { width: 95, fontSize: 12, fontFamily: "Inter_500Medium" },
  deptTrack: { flex: 1, height: 7, borderRadius: 4, overflow: "hidden" },
  deptFill: { height: 7, borderRadius: 4 },
  deptChip: { width: 40, borderRadius: 8, paddingVertical: 3, alignItems: "center" },
  deptChipText: { fontSize: 11, fontFamily: "Inter_700Bold" },
  topRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    paddingBottom: 10, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  medalBadge: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  medalNum: { fontSize: 13, fontFamily: "Inter_700Bold" },
  topInfo: { flex: 1 },
  topName: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  topDept: { fontSize: 11, fontFamily: "Inter_400Regular" },
  tasksBadge: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5 },
  tasksBadgeText: { fontSize: 12, fontFamily: "Inter_700Bold" },
  engRow: { flexDirection: "row", alignItems: "center", gap: 20 },
  engCircle: {
    width: 80, height: 80, borderRadius: 40, borderWidth: 5,
    alignItems: "center", justifyContent: "center",
  },
  engPct: { fontSize: 20, fontFamily: "Inter_700Bold" },
  engLabel: { fontSize: 10, fontFamily: "Inter_400Regular" },
  engStats: { flex: 1, gap: 10 },
  engStat: { flexDirection: "row", alignItems: "center", gap: 8 },
  engDot: { width: 8, height: 8, borderRadius: 4 },
  engStatLabel: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular" },
  engStatVal: { fontSize: 13, fontFamily: "Inter_700Bold" },
});
