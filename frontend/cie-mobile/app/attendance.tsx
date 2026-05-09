import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useMemo, useState } from "react";
import {
  Dimensions,
  KeyboardAvoidingView,
  Modal,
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

const { width: SCREEN_W } = Dimensions.get("window");

/* ─── Types ──────────────────────────────────────────────── */
type AttendanceState = "present" | "late" | "absent" | "unset";

interface SessionMember {
  id: string;
  name: string;
  initials: string;
  color: string;
  role: string;
  state: AttendanceState;
}

interface Session {
  id: string;
  title: string;
  time: string;
  venue: string;
  icon: React.ComponentProps<typeof Feather>["name"];
  color: string;
  bg: string;
  status: "live" | "upcoming" | "completed";
  members: SessionMember[];
}

/* ─── Static data ────────────────────────────────────────── */
const BASE_MEMBERS: Omit<SessionMember, "state">[] = [
  { id: "m1", name: "Arjun Kapoor",  initials: "AK", color: "#7C3AED", role: "Lead"   },
  { id: "m2", name: "Sneha Patel",   initials: "SP", color: "#1D4ED8", role: "Member" },
  { id: "m3", name: "Jordan Lee",    initials: "JL", color: "#15803D", role: "Member" },
  { id: "m4", name: "Casey Wong",    initials: "CW", color: "#DC2626", role: "Admin"  },
  { id: "m5", name: "Priya Sharma",  initials: "PS", color: "#0891B2", role: "Member" },
  { id: "m6", name: "Rohan Mehta",   initials: "RM", color: "#EA580C", role: "Member" },
];

const SESSIONS_BY_DAY: Record<number, Session[]> = {
  0: [
    {
      id: "mon1", title: "Design Sprint Planning", time: "09:30 AM", venue: "Room A-101",
      icon: "layout", color: "#7C3AED", bg: "#EDE9FE", status: "completed",
      members: BASE_MEMBERS.map((m, i) => ({ ...m, state: ["present","present","absent","present","late","present"][i] as AttendanceState })),
    },
    {
      id: "mon2", title: "Product Review", time: "03:00 PM", venue: "Main Hall",
      icon: "package", color: "#1D4ED8", bg: "#DBEAFE", status: "completed",
      members: BASE_MEMBERS.map((m, i) => ({ ...m, state: ["present","late","present","absent","present","present"][i] as AttendanceState })),
    },
  ],
  1: [
    {
      id: "tue1", title: "Weekly Sync", time: "10:00 AM", venue: "Zoom",
      icon: "video", color: "#15803D", bg: "#DCFCE7", status: "completed",
      members: BASE_MEMBERS.map((m, i) => ({ ...m, state: ["present","present","present","late","absent","present"][i] as AttendanceState })),
    },
  ],
  2: [
    {
      id: "wed1", title: "Hackathon Kickoff",    time: "09:00 AM", venue: "Main Hall",
      icon: "zap",  color: "#B45309", bg: "#FEF3C7", status: "completed",
      members: BASE_MEMBERS.map((m, i) => ({ ...m, state: ["present","present","absent","present","late","present"][i] as AttendanceState })),
    },
    {
      id: "wed2", title: "UI/UX Design Workshop", time: "01:30 PM", venue: "Room B",
      icon: "pen-tool", color: "#7C3AED", bg: "#EDE9FE", status: "live",
      members: BASE_MEMBERS.map((m, i) => ({ ...m, state: ["present","unset","unset","late","unset","present"][i] as AttendanceState })),
    },
    {
      id: "wed3", title: "Evening All-Hands", time: "05:00 PM", venue: "Auditorium",
      icon: "users", color: "#1D4ED8", bg: "#DBEAFE", status: "upcoming",
      members: BASE_MEMBERS.map((m) => ({ ...m, state: "unset" as AttendanceState })),
    },
  ],
  3: [
    {
      id: "thu1", title: "Finance Review", time: "11:00 AM", venue: "Conf Room 2",
      icon: "dollar-sign", color: "#DC2626", bg: "#FEE2E2", status: "upcoming",
      members: BASE_MEMBERS.map((m) => ({ ...m, state: "unset" as AttendanceState })),
    },
  ],
  4: [],
  5: [],
  6: [],
};

const TODAY_DOW = new Date().getDay(); // 0=Sun…6=Sat, remap to Mon=0
const REBASE = (d: number) => (d === 0 ? 6 : d - 1); // Mon-based index

/* ─── Helper components ──────────────────────────────────── */
const STATE_CONFIG: Record<AttendanceState, { label: string; bg: string; text: string; icon: React.ComponentProps<typeof Feather>["name"] }> = {
  present: { label: "Present", bg: "#DCFCE7", text: "#15803D", icon: "check-circle" },
  late:    { label: "Late",    bg: "#FEF3C7", text: "#B45309", icon: "clock"        },
  absent:  { label: "Absent",  bg: "#FEE2E2", text: "#DC2626", icon: "x-circle"     },
  unset:   { label: "—",       bg: "#F3F4F6", text: "#9CA3AF", icon: "minus-circle" },
};

const STATUS_CONFIG: Record<Session["status"], { label: string; bg: string; text: string }> = {
  live:      { label: "Live",      bg: "#DCFCE7", text: "#15803D" },
  upcoming:  { label: "Upcoming",  bg: "#EDE9FE", text: "#7C3AED" },
  completed: { label: "Completed", bg: "#F3F4F6", text: "#6B7280" },
};

function Avatar({ initials, color, size = 36 }: { initials: string; color: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 3, backgroundColor: color, alignItems: "center", justifyContent: "center" }}>
      <Text style={{ color: "#FFF", fontSize: size * 0.33, fontFamily: "Inter_700Bold" }}>{initials}</Text>
    </View>
  );
}

/* ─── QR Panel ────────────────────────────────────────────── */
function QRPanel({ session, onClose }: { session: Session; onClose: () => void }) {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  const cells = useMemo(() => {
    const grid: boolean[][] = [];
    for (let r = 0; r < 21; r++) {
      grid[r] = [];
      for (let c = 0; c < 21; c++) {
        const corner =
          (r < 7 && c < 7) || (r < 7 && c >= 14) || (r >= 14 && c < 7);
        grid[r][c] = corner || Math.random() > 0.55;
      }
    }
    return grid;
  }, [session.id]);

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[qr.container, { backgroundColor: colors.background, paddingTop: Platform.OS === "web" ? 24 : insets.top + 12, paddingBottom: Platform.OS === "web" ? 32 : insets.bottom + 24 }]}>
        <View style={qr.header}>
          <Text style={[qr.title, { color: colors.foreground }]}>Check-in QR</Text>
          <TouchableOpacity onPress={onClose}><Feather name="x" size={22} color={colors.mutedForeground} /></TouchableOpacity>
        </View>
        <View style={[qr.sessionBadge, { backgroundColor: session.bg }]}>
          <Feather name={session.icon} size={13} color={session.color} />
          <Text style={[qr.sessionName, { color: session.color }]}>{session.title} · {session.time}</Text>
        </View>
        <Text style={[qr.sub, { color: colors.mutedForeground }]}>Members scan this to check in instantly</Text>
        <View style={[qr.qrWrap, { backgroundColor: "#FFF", borderColor: colors.border }]}>
          {cells.map((row, r) => (
            <View key={r} style={{ flexDirection: "row" }}>
              {row.map((filled, c) => (
                <View key={c} style={{ width: 10, height: 10, backgroundColor: filled ? "#111827" : "transparent", borderRadius: 1 }} />
              ))}
            </View>
          ))}
        </View>
        <TouchableOpacity style={[qr.shareBtn, { backgroundColor: session.color }]} onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)}>
          <Feather name="share-2" size={16} color="#FFF" />
          <Text style={qr.shareBtnText}>Share check-in link</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[qr.closeBtn, { borderColor: colors.border }]} onPress={onClose}>
          <Text style={[qr.closeBtnText, { color: colors.foreground }]}>Close</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

const qr = StyleSheet.create({
  container:   { flex: 1, paddingHorizontal: 24, alignItems: "center" },
  header:      { width: "100%", flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 },
  title:       { fontSize: 20, fontFamily: "Inter_700Bold" },
  sessionBadge:{ flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7, marginBottom: 10 },
  sessionName: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  sub:         { fontSize: 13, fontFamily: "Inter_400Regular", marginBottom: 24, textAlign: "center" },
  qrWrap:      { padding: 18, borderRadius: 20, borderWidth: 1, marginBottom: 28 },
  shareBtn:    { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 16, paddingVertical: 15, paddingHorizontal: 40, marginBottom: 12 },
  shareBtnText:{ color: "#FFF", fontSize: 15, fontFamily: "Inter_700Bold" },
  closeBtn:    { borderWidth: 1, borderRadius: 16, paddingVertical: 13, paddingHorizontal: 40 },
  closeBtnText:{ fontSize: 15, fontFamily: "Inter_600SemiBold" },
});

/* ─── Mark Attendance Modal ──────────────────────────────── */
function MarkModal({
  session,
  onClose,
  onSave,
}: {
  session: Session;
  onClose: () => void;
  onSave: (id: string, members: SessionMember[]) => void;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [members, setMembers] = useState<SessionMember[]>(session.members);

  const cycle: AttendanceState[] = ["present", "late", "absent", "unset"];

  function toggle(idx: number) {
    Haptics.selectionAsync();
    setMembers((prev) => {
      const next = [...prev];
      const cur = cycle.indexOf(next[idx].state);
      next[idx] = { ...next[idx], state: cycle[(cur + 1) % cycle.length] };
      return next;
    });
  }

  function markAll(state: AttendanceState) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setMembers((prev) => prev.map((m) => ({ ...m, state })));
  }

  const presentCount = members.filter((m) => m.state === "present").length;
  const lateCount    = members.filter((m) => m.state === "late").length;

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={[mk.header, { paddingTop: Platform.OS === "web" ? 20 : insets.top + 10, borderBottomColor: colors.border }]}>
          <TouchableOpacity onPress={onClose}><Feather name="x" size={22} color={colors.mutedForeground} /></TouchableOpacity>
          <Text style={[mk.title, { color: colors.foreground }]}>Mark Attendance</Text>
          <TouchableOpacity onPress={() => { Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); onSave(session.id, members); onClose(); }}
            style={[mk.saveBtn, { backgroundColor: session.color }]}>
            <Text style={mk.saveBtnText}>Save</Text>
          </TouchableOpacity>
        </View>

        <View style={[mk.sessionRow, { backgroundColor: session.bg }]}>
          <Feather name={session.icon} size={14} color={session.color} />
          <Text style={[mk.sessionLabel, { color: session.color }]}>{session.title} · {session.time} · {session.venue}</Text>
        </View>

        <View style={[mk.bulkRow, { borderBottomColor: colors.border }]}>
          {(["present", "late", "absent"] as AttendanceState[]).map((s) => {
            const cfg = STATE_CONFIG[s];
            return (
              <TouchableOpacity key={s} style={[mk.bulkBtn, { backgroundColor: cfg.bg }]} onPress={() => markAll(s)}>
                <Feather name={cfg.icon} size={13} color={cfg.text} />
                <Text style={[mk.bulkText, { color: cfg.text }]}>All {cfg.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <ScrollView contentContainerStyle={{ paddingBottom: (Platform.OS === "web" ? 34 : insets.bottom) + 24 }} showsVerticalScrollIndicator={false}>
          {members.map((m, idx) => {
            const cfg = STATE_CONFIG[m.state];
            return (
              <TouchableOpacity key={m.id} style={[mk.memberRow, { borderBottomColor: colors.border }]} onPress={() => toggle(idx)} activeOpacity={0.85}>
                <Avatar initials={m.initials} color={m.color} size={42} />
                <View style={{ flex: 1 }}>
                  <Text style={[mk.memberName, { color: colors.foreground }]}>{m.name}</Text>
                  <Text style={[mk.memberRole, { color: colors.mutedForeground }]}>{m.role}</Text>
                </View>
                <View style={[mk.statePill, { backgroundColor: cfg.bg }]}>
                  <Feather name={cfg.icon} size={13} color={cfg.text} />
                  <Text style={[mk.stateText, { color: cfg.text }]}>{cfg.label}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={[mk.footer, { paddingBottom: Platform.OS === "web" ? 24 : insets.bottom + 12, borderTopColor: colors.border, backgroundColor: colors.background }]}>
          <Text style={[mk.footerText, { color: colors.mutedForeground }]}>
            {presentCount} present · {lateCount} late · {members.length - presentCount - lateCount} absent
          </Text>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const mk = StyleSheet.create({
  header:     { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  title:      { fontSize: 18, fontFamily: "Inter_700Bold" },
  saveBtn:    { borderRadius: 12, paddingHorizontal: 16, paddingVertical: 8 },
  saveBtnText:{ color: "#FFF", fontSize: 14, fontFamily: "Inter_700Bold" },
  sessionRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 20, paddingVertical: 12 },
  sessionLabel:{ fontSize: 13, fontFamily: "Inter_600SemiBold" },
  bulkRow:    { flexDirection: "row", gap: 8, paddingHorizontal: 20, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  bulkBtn:    { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5, borderRadius: 10, paddingVertical: 9 },
  bulkText:   { fontSize: 11, fontFamily: "Inter_700Bold" },
  memberRow:  { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  memberName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  memberRole: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  statePill:  { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  stateText:  { fontSize: 12, fontFamily: "Inter_700Bold" },
  footer:     { borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: 20, paddingTop: 12, alignItems: "center" },
  footerText: { fontSize: 13, fontFamily: "Inter_500Medium" },
});

/* ─── Session Card ────────────────────────────────────────── */
function SessionCard({
  session,
  onMark,
  onQR,
  canManage,
}: {
  session: Session;
  onMark: () => void;
  onQR:   () => void;
  canManage: boolean;
}) {
  const colors = useColors();
  const [expanded, setExpanded] = useState(false);
  const sc = STATUS_CONFIG[session.status];
  const presentCount = session.members.filter((m) => m.state === "present").length;
  const lateCount    = session.members.filter((m) => m.state === "late").length;
  const total        = session.members.length;
  const rate         = total > 0 ? Math.round(((presentCount + lateCount) / total) * 100) : 0;

  return (
    <View style={[sc_s.card, { backgroundColor: colors.card, borderColor: session.status === "live" ? session.color : colors.border, borderWidth: session.status === "live" ? 1.5 : 1 }]}>
      {/* Top row */}
      <TouchableOpacity style={sc_s.top} onPress={() => { Haptics.selectionAsync(); setExpanded((e) => !e); }} activeOpacity={0.88}>
        <View style={[sc_s.iconWrap, { backgroundColor: session.bg }]}>
          <Feather name={session.icon} size={18} color={session.color} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[sc_s.title, { color: colors.foreground }]}>{session.title}</Text>
          <View style={sc_s.metaRow}>
            <Feather name="clock" size={11} color={colors.mutedForeground} />
            <Text style={[sc_s.meta, { color: colors.mutedForeground }]}>{session.time}</Text>
            <Text style={[sc_s.dot, { color: colors.mutedForeground }]}>·</Text>
            <Feather name="map-pin" size={11} color={colors.mutedForeground} />
            <Text style={[sc_s.meta, { color: colors.mutedForeground }]}>{session.venue}</Text>
          </View>
        </View>
        <View style={{ alignItems: "flex-end", gap: 4 }}>
          <View style={[sc_s.statusPill, { backgroundColor: sc.bg }]}>
            {session.status === "live" && <View style={[sc_s.liveDot, { backgroundColor: sc.text }]} />}
            <Text style={[sc_s.statusText, { color: sc.text }]}>{sc.label}</Text>
          </View>
          <Feather name={expanded ? "chevron-up" : "chevron-down"} size={14} color={colors.mutedForeground} />
        </View>
      </TouchableOpacity>

      {/* Progress bar */}
      <View style={sc_s.progressWrap}>
        <View style={[sc_s.progressTrack, { backgroundColor: colors.muted }]}>
          <View style={[sc_s.progressFill, { width: `${rate}%` as any, backgroundColor: session.color }]} />
        </View>
        <Text style={[sc_s.progressLabel, { color: colors.mutedForeground }]}>
          {presentCount + lateCount}/{total} present
        </Text>
      </View>

      {/* Expanded: member rows + actions */}
      {expanded && (
        <View style={[sc_s.expandBody, { borderTopColor: colors.border }]}>
          {/* Summary row */}
          <View style={sc_s.summaryRow}>
            {(["present", "late", "absent", "unset"] as AttendanceState[]).map((state) => {
              const count = session.members.filter((m) => m.state === state).length;
              if (count === 0) return null;
              const cfg = STATE_CONFIG[state];
              return (
                <View key={state} style={[sc_s.summaryPill, { backgroundColor: cfg.bg }]}>
                  <Feather name={cfg.icon} size={11} color={cfg.text} />
                  <Text style={[sc_s.summaryText, { color: cfg.text }]}>{count} {cfg.label}</Text>
                </View>
              );
            })}
          </View>

          {/* Member list */}
          {session.members.map((m) => {
            const cfg = STATE_CONFIG[m.state];
            return (
              <View key={m.id} style={[sc_s.memberRow, { borderBottomColor: colors.border }]}>
                <Avatar initials={m.initials} color={m.color} size={34} />
                <View style={{ flex: 1 }}>
                  <Text style={[sc_s.memberName, { color: colors.foreground }]}>{m.name}</Text>
                  <Text style={[sc_s.memberRole, { color: colors.mutedForeground }]}>{m.role}</Text>
                </View>
                <View style={[sc_s.statePill, { backgroundColor: cfg.bg }]}>
                  <Feather name={cfg.icon} size={11} color={cfg.text} />
                  <Text style={[sc_s.stateText, { color: cfg.text }]}>{cfg.label}</Text>
                </View>
              </View>
            );
          })}

          {/* Action buttons */}
          {canManage && (
            <View style={sc_s.actions}>
              <TouchableOpacity
                style={[sc_s.actionBtn, { backgroundColor: session.color, flex: 2 }]}
                onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); onMark(); }}
              >
                <Feather name="edit-3" size={14} color="#FFF" />
                <Text style={sc_s.actionBtnText}>Mark attendance</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[sc_s.actionBtn, { backgroundColor: colors.muted, flex: 1 }]}
                onPress={() => { Haptics.selectionAsync(); onQR(); }}
              >
                <Feather name="grid" size={14} color={colors.foreground} />
                <Text style={[sc_s.actionBtnText, { color: colors.foreground }]}>QR Code</Text>
              </TouchableOpacity>
            </View>
          )}
          {!canManage && (
            <TouchableOpacity
              style={[sc_s.actionBtn, { backgroundColor: session.color, marginTop: 12 }]}
              onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); onMark(); }}
            >
              <Feather name="user-check" size={14} color="#FFF" />
              <Text style={sc_s.actionBtnText}>Check myself in</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
}

const sc_s = StyleSheet.create({
  card:         { borderRadius: 20, marginBottom: 12, overflow: "hidden" },
  top:          { flexDirection: "row", alignItems: "flex-start", gap: 12, padding: 14 },
  iconWrap:     { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  title:        { fontSize: 15, fontFamily: "Inter_700Bold" },
  metaRow:      { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4, flexWrap: "wrap" },
  meta:         { fontSize: 11, fontFamily: "Inter_400Regular" },
  dot:          { fontSize: 11 },
  statusPill:   { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4 },
  liveDot:      { width: 6, height: 6, borderRadius: 3 },
  statusText:   { fontSize: 10, fontFamily: "Inter_700Bold" },
  progressWrap: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, paddingBottom: 12 },
  progressTrack:{ flex: 1, height: 6, borderRadius: 3, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 3 },
  progressLabel:{ fontSize: 11, fontFamily: "Inter_500Medium" },
  expandBody:   { borderTopWidth: StyleSheet.hairlineWidth, padding: 14, paddingTop: 12, gap: 0 },
  summaryRow:   { flexDirection: "row", flexWrap: "wrap", gap: 6, marginBottom: 12 },
  summaryPill:  { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  summaryText:  { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  memberRow:    { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  memberName:   { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  memberRole:   { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 1 },
  statePill:    { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4 },
  stateText:    { fontSize: 10, fontFamily: "Inter_700Bold" },
  actions:      { flexDirection: "row", gap: 8, marginTop: 12 },
  actionBtn:    { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 14, paddingVertical: 13 },
  actionBtnText:{ color: "#FFF", fontSize: 13, fontFamily: "Inter_700Bold" },
});

/* ─── Weekly Trend Chart ─────────────────────────────────── */
function WeeklyChart({ days, rates, selectedDay, onSelect }: { days: string[]; rates: number[]; selectedDay: number; onSelect: (i: number) => void }) {
  const colors = useColors();
  const maxH = 60;
  return (
    <View style={chart.wrap}>
      {days.map((day, i) => {
        const h = Math.round((rates[i] / 100) * maxH);
        const active = i === selectedDay;
        return (
          <TouchableOpacity key={day} style={chart.col} onPress={() => { Haptics.selectionAsync(); onSelect(i); }} activeOpacity={0.8}>
            <Text style={[chart.rate, { color: active ? colors.primary : colors.mutedForeground }]}>
              {rates[i] > 0 ? `${rates[i]}%` : "–"}
            </Text>
            <View style={chart.barWrap}>
              <View style={[chart.barFill, {
                height: h,
                backgroundColor: active ? colors.primary : rates[i] > 75 ? "#DCFCE7" : rates[i] > 50 ? "#FEF3C7" : "#F3F4F6",
                borderRadius: 5,
              }]} />
            </View>
            <View style={[chart.dayChip, { backgroundColor: active ? colors.primary : "transparent" }]}>
              <Text style={[chart.dayText, { color: active ? "#FFF" : colors.mutedForeground }]}>{day}</Text>
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const chart = StyleSheet.create({
  wrap:    { flexDirection: "row", alignItems: "flex-end", gap: 0, paddingHorizontal: 4, paddingBottom: 4, paddingTop: 8 },
  col:     { flex: 1, alignItems: "center", gap: 4 },
  rate:    { fontSize: 9, fontFamily: "Inter_600SemiBold" },
  barWrap: { height: 60, justifyContent: "flex-end", width: "72%" },
  barFill: { width: "100%" },
  dayChip: { borderRadius: 999, width: 30, height: 20, alignItems: "center", justifyContent: "center" },
  dayText: { fontSize: 9, fontFamily: "Inter_700Bold" },
});

/* ─── Main Screen ─────────────────────────────────────────── */
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function AttendanceScreen() {
  const colors  = useColors();
  const insets  = useSafeAreaInsets();
  const topPad  = Platform.OS === "web" ? 67 : insets.top;
  const botPad  = Platform.OS === "web" ? 34 : insets.bottom;
  const { user } = useUser();
  const canManage = user.role === "admin" || user.role === "lead";

  const [selectedDay, setSelectedDay] = useState(REBASE(TODAY_DOW));
  const [sessions, setSessions]        = useState(SESSIONS_BY_DAY);
  const [markSession, setMarkSession]  = useState<Session | null>(null);
  const [qrSession,   setQrSession]    = useState<Session | null>(null);

  const todaySessions = sessions[selectedDay] ?? [];

  const dayRates = useMemo(() => DAYS.map((_, idx) => {
    const ss = sessions[idx] ?? [];
    if (!ss.length) return 0;
    const total   = ss.reduce((a, s) => a + s.members.length, 0);
    const present = ss.reduce((a, s) => a + s.members.filter((m) => m.state === "present" || m.state === "late").length, 0);
    return total > 0 ? Math.round((present / total) * 100) : 0;
  }), [sessions]);

  const todayStats = useMemo(() => {
    const total   = todaySessions.reduce((a, s) => a + s.members.length, 0);
    const present = todaySessions.reduce((a, s) => a + s.members.filter((m) => m.state === "present").length, 0);
    const late    = todaySessions.reduce((a, s) => a + s.members.filter((m) => m.state === "late").length, 0);
    const absent  = todaySessions.reduce((a, s) => a + s.members.filter((m) => m.state === "absent").length, 0);
    const rate    = total > 0 ? Math.round(((present + late) / total) * 100) : 0;
    const live    = todaySessions.filter((s) => s.status === "live").length;
    return { total, present, late, absent, rate, live, count: todaySessions.length };
  }, [todaySessions]);

  function handleSaveAttendance(sessionId: string, updatedMembers: SessionMember[]) {
    setSessions((prev) => {
      const newDays = { ...prev };
      for (const dayIdx of Object.keys(newDays)) {
        newDays[Number(dayIdx)] = newDays[Number(dayIdx)].map((s) =>
          s.id === sessionId ? { ...s, members: updatedMembers } : s
        );
      }
      return newDays;
    });
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* ── Header ── */}
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <HamburgerButton />
        <View>
          <Text style={[styles.title, { color: colors.foreground }]}>Attendance</Text>
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
            {todayStats.count} session{todayStats.count !== 1 ? "s" : ""} · {DAYS[selectedDay]}
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: botPad + 28 }} showsVerticalScrollIndicator={false}>

        {/* ── Weekly trend chart ── */}
        <View style={[styles.chartCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.chartTitle, { color: colors.foreground }]}>Weekly Attendance</Text>
          <WeeklyChart days={DAYS} rates={dayRates} selectedDay={selectedDay} onSelect={setSelectedDay} />
        </View>

        {/* ── Day stats ── */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.statsRow}>
          {[
            { label: "Sessions",   value: String(todayStats.count),  icon: "calendar"    as const, color: colors.primary,  bg: colors.secondary },
            { label: "Live now",   value: String(todayStats.live),   icon: "radio"       as const, color: "#15803D",       bg: "#DCFCE7"        },
            { label: "Present",    value: String(todayStats.present),icon: "check-circle"as const, color: "#0891B2",       bg: "#ECFEFF"        },
            { label: "Late",       value: String(todayStats.late),   icon: "clock"       as const, color: "#B45309",       bg: "#FEF3C7"        },
            { label: "Absent",     value: String(todayStats.absent), icon: "x-circle"    as const, color: "#DC2626",       bg: "#FEE2E2"        },
            { label: "Rate",       value: `${todayStats.rate}%`,     icon: "percent"     as const, color: "#7C3AED",       bg: "#EDE9FE"        },
          ].map((s) => (
            <View key={s.label} style={[styles.statChip, { backgroundColor: s.bg }]}>
              <Feather name={s.icon} size={16} color={s.color} />
              <Text style={[styles.statNum, { color: s.color }]}>{s.value}</Text>
              <Text style={[styles.statLabel, { color: s.color + "AA" }]}>{s.label}</Text>
            </View>
          ))}
        </ScrollView>

        {/* ── Sessions ── */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Sessions</Text>
          {todaySessions.length === 0 ? (
            <View style={[styles.empty, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Feather name="calendar" size={32} color={colors.mutedForeground} style={{ opacity: 0.4 }} />
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No sessions</Text>
              <Text style={[styles.emptyDesc, { color: colors.mutedForeground }]}>No events scheduled for {DAYS[selectedDay]}</Text>
            </View>
          ) : (
            todaySessions.map((s) => (
              <SessionCard
                key={s.id}
                session={s}
                canManage={canManage}
                onMark={() => setMarkSession(s)}
                onQR={() => setQrSession(s)}
              />
            ))
          )}
        </View>

        {/* ── Quick Legend ── */}
        <View style={[styles.legend, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.legendTitle, { color: colors.foreground }]}>Legend</Text>
          <View style={styles.legendRow}>
            {(Object.entries(STATE_CONFIG) as [AttendanceState, typeof STATE_CONFIG[AttendanceState]][]).map(([state, cfg]) => (
              <View key={state} style={[styles.legendPill, { backgroundColor: cfg.bg }]}>
                <Feather name={cfg.icon} size={11} color={cfg.text} />
                <Text style={[styles.legendText, { color: cfg.text }]}>{cfg.label}</Text>
              </View>
            ))}
          </View>
          <Text style={[styles.legendHint, { color: colors.mutedForeground }]}>
            Tap a session to expand. Tap member state to cycle through statuses.
          </Text>
        </View>
      </ScrollView>

      {markSession && (
        <MarkModal
          session={markSession}
          onClose={() => setMarkSession(null)}
          onSave={(id, members) => { handleSaveAttendance(id, members); setMarkSession(null); }}
        />
      )}
      {qrSession && <QRPanel session={qrSession} onClose={() => setQrSession(null)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container:  { flex: 1 },
  header:     { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, paddingBottom: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  title:      { fontSize: 24, fontFamily: "Inter_700Bold" },
  subtitle:   { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  chartCard:  { margin: 16, borderRadius: 20, borderWidth: 1, padding: 16 },
  chartTitle: { fontSize: 14, fontFamily: "Inter_700Bold", marginBottom: 4 },
  statsRow:   { paddingHorizontal: 16, gap: 8, paddingBottom: 4 },
  statChip:   { borderRadius: 18, padding: 14, alignItems: "center", gap: 4, minWidth: 80 },
  statNum:    { fontSize: 22, fontFamily: "Inter_700Bold" },
  statLabel:  { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  section:    { paddingHorizontal: 16, marginTop: 16 },
  sectionTitle:{ fontSize: 16, fontFamily: "Inter_700Bold", marginBottom: 12 },
  empty:      { borderRadius: 18, borderWidth: 1, padding: 32, alignItems: "center", gap: 8 },
  emptyTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  emptyDesc:  { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center" },
  legend:     { margin: 16, marginTop: 4, borderRadius: 18, borderWidth: 1, padding: 14, gap: 10 },
  legendTitle:{ fontSize: 13, fontFamily: "Inter_700Bold" },
  legendRow:  { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  legendPill: { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 },
  legendText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  legendHint: { fontSize: 11, fontFamily: "Inter_400Regular", lineHeight: 16 },
});
