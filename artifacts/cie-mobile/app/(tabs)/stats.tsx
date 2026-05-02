import { Feather } from "@expo/vector-icons";
import React, { useMemo } from "react";
import {
  Dimensions,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { HamburgerButton } from "@/components/HamburgerButton";
import type { Priority, Status } from "@/context/TaskContext";
import { useTaskContext } from "@/context/TaskContext";
import { useColors } from "@/hooks/useColors";

const { width } = Dimensions.get("window");
const BAR_MAX_WIDTH = width - 40 - 80;
const TAB_BAR_HEIGHT = 60;

function StatCard({ label, value, color, bg }: { label: string; value: number; color: string; bg: string }) {
  return (
    <View style={[styles.statCard, { backgroundColor: bg }]}>
      <Text style={[styles.statNum, { color }]}>{value}</Text>
      <Text style={[styles.statLabel, { color }]}>{label}</Text>
    </View>
  );
}

function BarRow({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  const colors = useColors();
  const barWidth = max > 0 ? (value / max) * BAR_MAX_WIDTH : 0;
  return (
    <View style={styles.barRow}>
      <Text style={[styles.barLabel, { color: colors.mutedForeground }]} numberOfLines={1}>
        {label}
      </Text>
      <View style={styles.barTrack}>
        <View style={[styles.barFill, { width: barWidth, backgroundColor: color }]} />
      </View>
      <Text style={[styles.barValue, { color: colors.foreground }]}>{value}</Text>
    </View>
  );
}

export default function StatsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const { tasks } = useTaskContext();

  const stats = useMemo(() => {
    const byStatus: Record<Status, number> = {
      pending: 0,
      accepted: 0,
      in_progress: 0,
      completed: 0,
      approved: 0,
      rejected: 0,
    };
    const byPriority: Record<Priority, number> = { high: 0, medium: 0, low: 0 };

    tasks.forEach((t) => {
      byStatus[t.status] = (byStatus[t.status] || 0) + 1;
      byPriority[t.priority] = (byPriority[t.priority] || 0) + 1;
    });

    const total = tasks.length;
    const completed = byStatus.completed + byStatus.approved;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    const active = byStatus.in_progress + byStatus.accepted;

    return { byStatus, byPriority, total, completed, completionRate, active };
  }, [tasks]);

  const maxStatus = Math.max(...Object.values(stats.byStatus));
  const maxPriority = Math.max(...Object.values(stats.byPriority));

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{
        paddingHorizontal: 20,
        paddingTop: topPad + 12,
        paddingBottom: bottomPad + TAB_BAR_HEIGHT + 16,
      }}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.pageHeader}>
        <HamburgerButton />
        <View>
          <Text style={[styles.pageTitle, { color: colors.foreground }]}>Overview</Text>
          <Text style={[styles.pageDesc, { color: colors.mutedForeground }]}>
            Your team's task progress at a glance
          </Text>
        </View>
      </View>

      {/* Summary cards */}
      <View style={styles.cardGrid}>
        <StatCard label="Total" value={stats.total} color={colors.primary} bg={colors.secondary} />
        <StatCard label="Active" value={stats.active} color={colors.medium} bg={colors.mediumBg} />
        <StatCard label="Done" value={stats.completed} color={colors.low} bg={colors.lowBg} />
        <StatCard label="Overdue" value={stats.byStatus.rejected} color={colors.high} bg={colors.highBg} />
      </View>

      {/* Completion rate */}
      <View style={[styles.rateCard, { backgroundColor: colors.primary }]}>
        <View>
          <Text style={styles.rateLabel}>Completion Rate</Text>
          <Text style={styles.rateNum}>{stats.completionRate}%</Text>
        </View>
        <View style={styles.rateCircle}>
          <Feather name="trending-up" size={28} color="rgba(255,255,255,0.8)" />
        </View>
      </View>

      {/* By Status */}
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>By Status</Text>
        <BarRow label="In Progress" value={stats.byStatus.in_progress} max={maxStatus} color={colors.primary} />
        <BarRow label="Pending" value={stats.byStatus.pending} max={maxStatus} color={colors.medium} />
        <BarRow label="Completed" value={stats.byStatus.completed} max={maxStatus} color={colors.low} />
        <BarRow label="Accepted" value={stats.byStatus.accepted} max={maxStatus} color="#60A5FA" />
      </View>

      {/* By Priority */}
      <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.foreground }]}>By Priority</Text>
        <BarRow label="High" value={stats.byPriority.high} max={maxPriority} color={colors.high} />
        <BarRow label="Medium" value={stats.byPriority.medium} max={maxPriority} color={colors.medium} />
        <BarRow label="Low" value={stats.byPriority.low} max={maxPriority} color={colors.low} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  pageHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    marginBottom: 16,
  },
  pageTitle: {
    fontSize: 26,
    fontFamily: "Inter_700Bold",
    marginBottom: 4,
  },
  pageDesc: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    marginBottom: 20,
  },
  cardGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 14,
  },
  statCard: {
    flex: 1,
    minWidth: "45%",
    borderRadius: 14,
    padding: 14,
    alignItems: "center",
  },
  statNum: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
  },
  statLabel: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    marginTop: 2,
  },
  rateCard: {
    borderRadius: 18,
    padding: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  rateLabel: {
    color: "rgba(255,255,255,0.75)",
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    marginBottom: 4,
  },
  rateNum: {
    color: "#FFFFFF",
    fontSize: 36,
    fontFamily: "Inter_700Bold",
  },
  rateCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  section: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
  },
  sectionTitle: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
    marginBottom: 14,
  },
  barRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
    gap: 8,
  },
  barLabel: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    width: 70,
  },
  barTrack: {
    flex: 1,
    height: 8,
    backgroundColor: "#F0EDFC",
    borderRadius: 4,
    overflow: "hidden",
  },
  barFill: {
    height: "100%",
    borderRadius: 4,
  },
  barValue: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    width: 22,
    textAlign: "right",
  },
});
