import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useMemo, useState } from "react";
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
import { useTaskContext } from "@/context/TaskContext";
import { useUser } from "@/context/UserContext";
import { useColors } from "@/hooks/useColors";

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const SESSIONS = [
  { id: "s1", title: "Hackathon Kickoff", time: "09:00 AM", venue: "Main Hall", present: 42, total: 48, status: "live" },
  { id: "s2", title: "Design Workshop", time: "01:30 PM", venue: "Room B", present: 28, total: 32, status: "upcoming" },
  { id: "s3", title: "Weekly Sync", time: "05:00 PM", venue: "Zoom", present: 18, total: 20, status: "completed" },
];

const MEMBERS = [
  { name: "Arjun Kapoor", role: "Lead", initials: "AK", color: "#7C3AED", state: "Present" },
  { name: "Sneha Patel", role: "Member", initials: "SP", color: "#1D4ED8", state: "Present" },
  { name: "Jordan Lee", role: "Member", initials: "JL", color: "#15803D", state: "Absent" },
  { name: "Casey Wong", role: "Admin", initials: "CW", color: "#DC2626", state: "Late" },
];

function StatCard({ label, value, hint, icon, color, bg }: { label: string; value: string; hint: string; icon: React.ComponentProps<typeof Feather>["name"]; color: string; bg: string }) {
  return (
    <View style={[styles.statCard, { backgroundColor: bg }]}> 
      <View style={[styles.statIcon, { backgroundColor: color + "22" }]}>
        <Feather name={icon} size={16} color={color} />
      </View>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={[styles.statLabel, { color }]}>{label}</Text>
      <Text style={[styles.statHint, { color: color + "AA" }]}>{hint}</Text>
    </View>
  );
}

function MemberRow({ item }: { item: typeof MEMBERS[number] }) {
  return (
    <View style={styles.memberRow}>
      <View style={[styles.avatar, { backgroundColor: item.color }]}>
        <Text style={styles.avatarText}>{item.initials}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.memberName}>{item.name}</Text>
        <Text style={styles.memberRole}>{item.role}</Text>
      </View>
      <View style={[styles.statePill, { backgroundColor: item.state === "Present" ? "#DCFCE7" : item.state === "Late" ? "#FEF3C7" : "#FEE2E2" }]}>
        <Text style={[styles.stateText, { color: item.state === "Present" ? "#15803D" : item.state === "Late" ? "#B45309" : "#DC2626" }]}>{item.state}</Text>
      </View>
    </View>
  );
}

export default function AttendanceScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const { tasks } = useTaskContext();
  const { user } = useUser();
  const [selectedDay, setSelectedDay] = useState(2);

  const totalSessions = SESSIONS.length;
  const liveSessions = SESSIONS.filter((s) => s.status === "live").length;
  const attendanceRate = Math.round((SESSIONS.reduce((sum, s) => sum + s.present, 0) / SESSIONS.reduce((sum, s) => sum + s.total, 0)) * 100);
  const taskLinkedRate = Math.min(100, Math.round((tasks.length / (tasks.length + 12)) * 100));

  const selectedSession = useMemo(() => SESSIONS[selectedDay % SESSIONS.length], [selectedDay]);

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]} contentContainerStyle={{ paddingTop: topPad + 12, paddingBottom: bottomPad + 28 }} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <HamburgerButton />
        <View>
          <Text style={[styles.title, { color: colors.foreground }]}>Attendance</Text>
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>Track event attendance and check-ins</Text>
        </View>
      </View>

      <View style={styles.dayRow}>
        {DAYS.map((day, index) => (
          <TouchableOpacity key={day} onPress={() => { Haptics.selectionAsync(); setSelectedDay(index); }} style={[styles.dayChip, { backgroundColor: selectedDay === index ? colors.primary : colors.card, borderColor: selectedDay === index ? colors.primary : colors.border }]}>
            <Text style={[styles.dayChipText, { color: selectedDay === index ? "#FFF" : colors.mutedForeground }]}>{day}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.statsGrid}>
        <StatCard label="Sessions" value={String(totalSessions)} hint="Today" icon="calendar" color={colors.primary} bg={colors.secondary} />
        <StatCard label="Live" value={String(liveSessions)} hint="Now" icon="radio" color="#15803D" bg="#DCFCE7" />
        <StatCard label="Attendance" value={`${attendanceRate}%`} hint="Average" icon="users" color="#B45309" bg="#FEF3C7" />
        <StatCard label="Linked Tasks" value={`${taskLinkedRate}%`} hint="Activity" icon="check-square" color="#DC2626" bg="#FEE2E2" />
      </View>

      <View style={[styles.heroCard, { backgroundColor: colors.card, borderColor: colors.border }]}> 
        <View style={styles.heroTop}>
          <View>
            <Text style={[styles.heroKicker, { color: colors.mutedForeground }]}>NEXT SESSION</Text>
            <Text style={[styles.heroTitle, { color: colors.foreground }]}>{selectedSession.title}</Text>
            <Text style={[styles.heroMeta, { color: colors.mutedForeground }]}>{selectedSession.time} · {selectedSession.venue}</Text>
          </View>
          <View style={[styles.heroPill, { backgroundColor: selectedSession.status === "live" ? "#DCFCE7" : selectedSession.status === "upcoming" ? "#EDE9FE" : "#FEF3C7" }]}>
            <Text style={[styles.heroPillText, { color: selectedSession.status === "live" ? "#15803D" : selectedSession.status === "upcoming" ? "#7C3AED" : "#B45309" }]}>{selectedSession.status}</Text>
          </View>
        </View>
        <View style={styles.progressWrap}>
          <View style={[styles.progressTrack, { backgroundColor: colors.muted }]}> 
            <View style={[styles.progressFill, { width: `${(selectedSession.present / selectedSession.total) * 100}%`, backgroundColor: colors.primary }]} />
          </View>
          <Text style={[styles.progressText, { color: colors.mutedForeground }]}>{selectedSession.present} / {selectedSession.total} present</Text>
        </View>
        <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.primary }]} onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)}>
          <Feather name="user-check" size={16} color="#FFF" />
          <Text style={styles.actionBtnText}>Mark attendance</Text>
        </TouchableOpacity>
      </View>

      <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Members</Text>
      <View style={[styles.memberCard, { backgroundColor: colors.card, borderColor: colors.border }]}> 
        {MEMBERS.map((item) => <MemberRow key={item.name} item={item} />)}
      </View>

      <Text style={[styles.sectionTitle, { color: colors.foreground, marginTop: 16 }]}>Quick Insights</Text>
      <View style={styles.insightRow}>
        <View style={[styles.insightCard, { backgroundColor: "#ECFEFF" }]}>
          <Feather name="clock" size={16} color="#0891B2" />
          <Text style={styles.insightValue}>12 late check-ins</Text>
        </View>
        <View style={[styles.insightCard, { backgroundColor: "#EEF2FF" }]}>
          <Feather name="map-pin" size={16} color="#4F46E5" />
          <Text style={styles.insightValue}>3 venues</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, marginBottom: 16 },
  title: { fontSize: 24, fontFamily: "Inter_700Bold" },
  subtitle: { fontSize: 13, fontFamily: "Inter_400Regular", marginTop: 2 },
  dayRow: { flexDirection: "row", gap: 8, paddingHorizontal: 20, marginBottom: 16, flexWrap: "wrap" },
  dayChip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  dayChipText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, paddingHorizontal: 20, marginBottom: 16 },
  statCard: { width: "48%", borderRadius: 18, padding: 14, gap: 4 },
  statIcon: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  statValue: { fontSize: 24, fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 13, fontFamily: "Inter_700Bold" },
  statHint: { fontSize: 11, fontFamily: "Inter_500Medium" },
  heroCard: { borderRadius: 22, borderWidth: 1, padding: 16, marginHorizontal: 20, marginBottom: 16, gap: 14 },
  heroTop: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 12 },
  heroKicker: { fontSize: 11, fontFamily: "Inter_700Bold", letterSpacing: 0.8 },
  heroTitle: { fontSize: 18, fontFamily: "Inter_700Bold", marginTop: 4 },
  heroMeta: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 4 },
  heroPill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  heroPillText: { fontSize: 11, fontFamily: "Inter_700Bold" },
  progressWrap: { gap: 6 },
  progressTrack: { height: 8, borderRadius: 999, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 999 },
  progressText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  actionBtn: { borderRadius: 16, paddingVertical: 14, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 8 },
  actionBtnText: { color: "#FFF", fontSize: 14, fontFamily: "Inter_700Bold" },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_700Bold", paddingHorizontal: 20, marginBottom: 10 },
  memberCard: { borderRadius: 18, borderWidth: 1, marginHorizontal: 20, paddingVertical: 6 },
  memberRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
  avatar: { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#FFF", fontSize: 12, fontFamily: "Inter_700Bold" },
  memberName: { fontSize: 14, fontFamily: "Inter_700Bold", color: "#111827" },
  memberRole: { fontSize: 11, fontFamily: "Inter_500Medium", color: "#6B7280", marginTop: 2 },
  statePill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  stateText: { fontSize: 11, fontFamily: "Inter_700Bold" },
  insightRow: { flexDirection: "row", gap: 10, paddingHorizontal: 20 },
  insightCard: { flex: 1, borderRadius: 16, padding: 14, flexDirection: "row", alignItems: "center", gap: 8 },
  insightValue: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: "#111827" },
});