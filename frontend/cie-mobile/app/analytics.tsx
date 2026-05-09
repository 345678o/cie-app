import { Feather } from "@expo/vector-icons";
import React, { useMemo } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HamburgerButton } from "@/components/HamburgerButton";
import { useTaskContext } from "@/context/TaskContext";
import { useUser } from "@/context/UserContext";
import { useColors } from "@/hooks/useColors";

function StatCard({ label, value, icon, bg, textColor, sub }: { label: string; value: string | number; icon: React.ComponentProps<typeof Feather>["name"]; bg: string; textColor: string; sub?: string }) {
  const colors = useColors();
  return (
    <View style={[card.wrap, { backgroundColor: bg }]}>
      <Feather name={icon} size={18} color={textColor} />
      <Text style={[card.value, { color: textColor }]}>{value}</Text>
      <Text style={[card.label, { color: textColor, opacity: 0.75 }]}>{label}</Text>
      {sub ? <Text style={[card.sub, { color: textColor, opacity: 0.6 }]}>{sub}</Text> : null}
    </View>
  );
}

const card = StyleSheet.create({
  wrap: { flex: 1, borderRadius: 16, padding: 14, gap: 4, minWidth: 100 },
  value: { fontSize: 26, fontFamily: "Inter_700Bold", lineHeight: 30 },
  label: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  sub: { fontSize: 10, fontFamily: "Inter_400Regular" },
});

function HBar({ label, value, max, color, bg, colors }: { label: string; value: number; max: number; color: string; bg: string; colors: any }) {
  const pct = max === 0 ? 0 : Math.round((value / max) * 100);
  return (
    <View style={bar.row}>
      <Text style={[bar.label, { color: colors.foreground }]} numberOfLines={1}>{label}</Text>
      <View style={[bar.track, { backgroundColor: colors.muted }]}>
        <View style={[bar.fill, { width: `${pct}%` as any, backgroundColor: color }]} />
      </View>
      <View style={[bar.chip, { backgroundColor: bg }]}>
        <Text style={[bar.chipText, { color }]}>{value}</Text>
      </View>
    </View>
  );
}

const bar = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  label: { width: 90, fontSize: 12, fontFamily: "Inter_500Medium" },
  track: { flex: 1, height: 8, borderRadius: 4, overflow: "hidden" },
  fill: { height: 8, borderRadius: 4 },
  chip: { width: 32, borderRadius: 8, paddingVertical: 3, alignItems: "center" },
  chipText: { fontSize: 11, fontFamily: "Inter_700Bold" },
});

const DEPT_COLORS = ["#7C3AED", "#1D4ED8", "#DB2777", "#15803D", "#B45309", "#C2410C", "#166534"];

export default function AnalyticsScreen() {
  const colors = useColors();
  const { user, isAdmin, isLead } = useUser();
  const { tasks } = useTaskContext();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === "completed" || t.status === "approved").length;
    const inProgress = tasks.filter((t) => t.status === "in_progress").length;
    const pending = tasks.filter((t) => t.status === "pending").length;
    const high = tasks.filter((t) => t.priority === "high").length;
    const medium = tasks.filter((t) => t.priority === "medium").length;
    const low = tasks.filter((t) => t.priority === "low").length;
    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, inProgress, pending, high, medium, low, rate };
  }, [tasks]);

  const DEPT_STATS = [
    { name: "Technical",      tasks: 12 },
    { name: "Graphic Design", tasks: 7 },
    { name: "Content",        tasks: 9 },
    { name: "Photography",    tasks: 4 },
    { name: "Creatives",      tasks: 6 },
    { name: "Promotions",     tasks: 5 },
    { name: "Operations",     tasks: 8 },
  ];

  const maxDept = Math.max(...DEPT_STATS.map((d) => d.tasks));

  const ROLE_NOTE = isAdmin
    ? "Org-wide overview — all departments"
    : isLead
    ? `Your department view — ${user.department}`
    : "Personal productivity summary";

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
            <Text style={[styles.title, { color: colors.foreground }]}>Analytics</Text>
            <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>{ROLE_NOTE}</Text>
          </View>
        </View>
      </View>

      <View style={styles.content}>
        {/* Completion rate */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.sectionHeader}>
            <Feather name="trending-up" size={16} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Completion Rate</Text>
          </View>
          <View style={styles.rateRow}>
            <View style={styles.rateCircleWrap}>
              <View style={[styles.rateCircle, { borderColor: colors.primary }]}>
                <Text style={[styles.ratePct, { color: colors.primary }]}>{stats.rate}%</Text>
                <Text style={[styles.rateLabel, { color: colors.mutedForeground }]}>done</Text>
              </View>
            </View>
            <View style={styles.rateDetails}>
              {[
                { label: "Completed", value: stats.completed, color: colors.low, bg: colors.lowBg },
                { label: "In Progress", value: stats.inProgress, color: colors.medium, bg: colors.mediumBg },
                { label: "Pending", value: stats.pending, color: colors.mutedForeground, bg: colors.muted },
              ].map((s) => (
                <View key={s.label} style={styles.rateRow2}>
                  <View style={[styles.dot, { backgroundColor: s.color }]} />
                  <Text style={[styles.rateDetailLabel, { color: colors.mutedForeground }]}>{s.label}</Text>
                  <View style={[styles.rateChip, { backgroundColor: s.bg }]}>
                    <Text style={[styles.rateChipText, { color: s.color }]}>{s.value}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </View>

        {/* Summary stat cards */}
        <View style={styles.statRow}>
          <StatCard label="Total Tasks" value={stats.total} icon="clipboard" bg={colors.secondary} textColor={colors.primary} />
          <StatCard label="High Priority" value={stats.high} icon="alert-circle" bg={colors.highBg} textColor={colors.high} sub={`${stats.medium} medium`} />
        </View>

        {/* Priority breakdown */}
        <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.sectionHeader}>
            <Feather name="flag" size={16} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Priority Breakdown</Text>
          </View>
          <View style={styles.barsWrap}>
            <HBar label="High" value={stats.high} max={stats.total} color={colors.high} bg={colors.highBg} colors={colors} />
            <HBar label="Medium" value={stats.medium} max={stats.total} color={colors.medium} bg={colors.mediumBg} colors={colors} />
            <HBar label="Low" value={stats.low} max={stats.total} color={colors.low} bg={colors.lowBg} colors={colors} />
          </View>
        </View>

        {/* Department activity — admin & lead only */}
        {(isAdmin || isLead) && (
          <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.sectionHeader}>
              <Feather name="layers" size={16} color={colors.primary} />
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
                {isAdmin ? "Department Activity" : "Your Department"}
              </Text>
            </View>
            <View style={styles.barsWrap}>
              {(isAdmin ? DEPT_STATS : DEPT_STATS.filter((d) => d.name.toLowerCase().includes(user.department.split(" ")[0].toLowerCase()))).map((d, i) => (
                <HBar
                  key={d.name}
                  label={d.name}
                  value={d.tasks}
                  max={maxDept}
                  color={DEPT_COLORS[i % DEPT_COLORS.length]}
                  bg={`${DEPT_COLORS[i % DEPT_COLORS.length]}22`}
                  colors={colors}
                />
              ))}
            </View>
          </View>
        )}

        {/* Member personal summary */}
        {!isAdmin && !isLead && (
          <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.sectionHeader}>
              <Feather name="award" size={16} color={colors.primary} />
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Your Performance</Text>
            </View>
            <View style={styles.statRow}>
              <StatCard label="Your Tasks" value={stats.total} icon="check-square" bg={colors.secondary} textColor={colors.primary} />
              <StatCard label="Completed" value={stats.completed} icon="check-circle" bg={colors.lowBg} textColor={colors.low} />
            </View>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 20, paddingBottom: 14, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  title: { fontSize: 22, fontFamily: "Inter_700Bold" },
  subtitle: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  content: { padding: 16, gap: 14 },
  section: { borderRadius: 16, padding: 16, borderWidth: 1, gap: 14 },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  sectionTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  statRow: { flexDirection: "row", gap: 10 },
  rateRow: { flexDirection: "row", alignItems: "center", gap: 20 },
  rateCircleWrap: { alignItems: "center", justifyContent: "center" },
  rateCircle: {
    width: 90, height: 90, borderRadius: 45, borderWidth: 6,
    alignItems: "center", justifyContent: "center",
  },
  ratePct: { fontSize: 22, fontFamily: "Inter_700Bold" },
  rateLabel: { fontSize: 11, fontFamily: "Inter_400Regular" },
  rateDetails: { flex: 1, gap: 10 },
  rateRow2: { flexDirection: "row", alignItems: "center", gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  rateDetailLabel: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular" },
  rateChip: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  rateChipText: { fontSize: 12, fontFamily: "Inter_700Bold" },
  barsWrap: { gap: 12 },
});
