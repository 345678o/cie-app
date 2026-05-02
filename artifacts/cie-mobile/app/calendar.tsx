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
import { useColors } from "@/hooks/useColors";

type EventType = "Task" | "Workshop" | "Hackathon" | "Meeting" | "Social" | "Competition" | "Deadline";

interface CalEvent {
  id: string;
  title: string;
  type: EventType;
  date: string; // YYYY-MM-DD
  time?: string;
  location?: string;
  important?: boolean;
}

const TYPE_CONFIG: Record<EventType, { dot: string; bg: string; text: string; icon: React.ComponentProps<typeof Feather>["name"] }> = {
  Task:        { dot: "#7C3AED", bg: "#EDE9FE", text: "#7C3AED", icon: "check-square" },
  Workshop:    { dot: "#DB2777", bg: "#FCE7F3", text: "#DB2777", icon: "book-open"    },
  Hackathon:   { dot: "#1D4ED8", bg: "#DBEAFE", text: "#1D4ED8", icon: "zap"          },
  Meeting:     { dot: "#B45309", bg: "#FEF3C7", text: "#B45309", icon: "users"        },
  Social:      { dot: "#15803D", bg: "#DCFCE7", text: "#15803D", icon: "coffee"       },
  Competition: { dot: "#0891B2", bg: "#CFFAFE", text: "#0891B2", icon: "award"        },
  Deadline:    { dot: "#DC2626", bg: "#FEE2E2", text: "#DC2626", icon: "alert-circle" },
};

const today = new Date();
const pad = (n: number) => String(n).padStart(2, "0");
const toISO = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;

// Seed events relative to today's month
const Y = today.getFullYear();
const M = today.getMonth();

const ALL_EVENTS: CalEvent[] = [
  { id:  "1", title: "Monthly All-Hands Meeting",      type: "Meeting",     date: toISO(Y, M, 3),  time: "5:30 PM", location: "Conference Room 101", important: false },
  { id:  "2", title: "UI/UX Design Workshop",          type: "Workshop",    date: toISO(Y, M, 7),  time: "2:00 PM", location: "Design Lab, Block C", important: true  },
  { id:  "3", title: "Dashboard Design Due",           type: "Deadline",    date: toISO(Y, M, 9),  time: "11:59 PM",                                important: true  },
  { id:  "4", title: "Semester Project Submission",    type: "Deadline",    date: toISO(Y, M, 10), time: "11:59 PM",                                important: true  },
  { id:  "5", title: "Q2 Hackathon 2025",              type: "Hackathon",   date: toISO(Y, M, 14), time: "9:00 AM", location: "Main Auditorium",     important: true  },
  { id:  "6", title: "Q2 Hackathon 2025 (Day 2)",     type: "Hackathon",   date: toISO(Y, M, 15), time: "9:00 AM", location: "Main Auditorium",     important: false },
  { id:  "7", title: "Content Team Task Deadline",     type: "Task",        date: toISO(Y, M, 17), time: "5:00 PM",                                 important: false },
  { id:  "8", title: "End-of-Semester Celebration",   type: "Social",      date: toISO(Y, M, 21), time: "6:00 PM", location: "CIE Lounge",          important: false },
  { id:  "9", title: "Inter-College Tech Fest",        type: "Competition", date: toISO(Y, M, 24), time: "8:00 AM", location: "Tech University",     important: true  },
  { id: "10", title: "Monthly Report Due",             type: "Deadline",    date: toISO(Y, M, 30), time: "11:59 PM",                                important: true  },
  { id: "11", title: "Photography Workshop",           type: "Workshop",    date: toISO(Y, M, 28), time: "3:00 PM", location: "Studio B",            important: false },
  { id: "12", title: "Core Team Weekly Sync",          type: "Meeting",     date: toISO(Y, M, 5),  time: "4:00 PM", location: "CIE Room",            important: false },
  { id: "13", title: "Core Team Weekly Sync",          type: "Meeting",     date: toISO(Y, M, 12), time: "4:00 PM", location: "CIE Room",            important: false },
  { id: "14", title: "Core Team Weekly Sync",          type: "Meeting",     date: toISO(Y, M, 19), time: "4:00 PM", location: "CIE Room",            important: false },
  { id: "15", title: "Landing Page Design Due",        type: "Task",        date: toISO(Y, M, 2),  time: "11:59 PM",                                important: false },
];

const DAYS_OF_WEEK = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTH_NAMES = ["January","February","March","April","May","June","July","August","September","October","November","December"];

function buildCalendarGrid(year: number, month: number) {
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrev = new Date(year, month, 0).getDate();
  const cells: { day: number; month: "prev" | "curr" | "next" }[] = [];

  for (let i = firstDay - 1; i >= 0; i--) cells.push({ day: daysInPrev - i, month: "prev" });
  for (let d = 1; d <= daysInMonth; d++) cells.push({ day: d, month: "curr" });
  const remaining = 42 - cells.length;
  for (let d = 1; d <= remaining; d++) cells.push({ day: d, month: "next" });
  return cells;
}

function todayISO() { return `${Y}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`; }

export default function CalendarScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [tab, setTab] = useState<"calendar" | "reminders">("calendar");

  const grid = useMemo(() => buildCalendarGrid(viewYear, viewMonth), [viewYear, viewMonth]);

  const eventsByDate = useMemo(() => {
    const map: Record<string, CalEvent[]> = {};
    ALL_EVENTS.forEach((e) => {
      if (!map[e.date]) map[e.date] = [];
      map[e.date].push(e);
    });
    return map;
  }, []);

  const selectedEvents = eventsByDate[selectedDate] ?? [];

  const importantDates = ALL_EVENTS.filter((e) => e.important).sort((a, b) => a.date.localeCompare(b.date));

  const upcomingReminders = ALL_EVENTS
    .filter((e) => e.date >= todayISO())
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 8);

  function prevMonth() {
    Haptics.selectionAsync();
    if (viewMonth === 0) { setViewYear(viewYear - 1); setViewMonth(11); }
    else setViewMonth(viewMonth - 1);
  }
  function nextMonth() {
    Haptics.selectionAsync();
    if (viewMonth === 11) { setViewYear(viewYear + 1); setViewMonth(0); }
    else setViewMonth(viewMonth + 1);
  }

  function formatDisplayDate(iso: string) {
    const d = new Date(iso);
    return d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  }

  function daysUntil(iso: string) {
    const diff = new Date(iso).setHours(0,0,0,0) - new Date().setHours(0,0,0,0);
    const d = Math.round(diff / 86400000);
    if (d === 0) return "Today";
    if (d === 1) return "Tomorrow";
    if (d < 0)  return `${-d}d ago`;
    return `In ${d}d`;
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <View style={styles.titleRow}>
          <HamburgerButton />
          <Text style={[styles.title, { color: colors.foreground }]}>Calendar</Text>
        </View>
        <View style={styles.tabPills}>
          {(["calendar", "reminders"] as const).map((t) => (
            <TouchableOpacity
              key={t}
              style={[styles.tabPill, { backgroundColor: tab === t ? colors.primary : colors.muted }]}
              onPress={() => { Haptics.selectionAsync(); setTab(t); }}
            >
              <Feather name={t === "calendar" ? "calendar" : "bell"} size={13} color={tab === t ? "#FFF" : colors.mutedForeground} />
              <Text style={[styles.tabPillText, { color: tab === t ? "#FFF" : colors.mutedForeground }]}>
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {tab === "calendar" && (
        <ScrollView contentContainerStyle={{ paddingBottom: bottomPad + 32 }} showsVerticalScrollIndicator={false}>
          {/* Month navigator */}
          <View style={styles.monthNav}>
            <TouchableOpacity onPress={prevMonth} style={[styles.monthBtn, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Feather name="chevron-left" size={18} color={colors.foreground} />
            </TouchableOpacity>
            <Text style={[styles.monthLabel, { color: colors.foreground }]}>
              {MONTH_NAMES[viewMonth]} {viewYear}
            </Text>
            <TouchableOpacity onPress={nextMonth} style={[styles.monthBtn, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Feather name="chevron-right" size={18} color={colors.foreground} />
            </TouchableOpacity>
          </View>

          {/* Day-of-week headers */}
          <View style={styles.dowRow}>
            {DAYS_OF_WEEK.map((d) => (
              <Text key={d} style={[styles.dowLabel, { color: colors.mutedForeground }]}>{d}</Text>
            ))}
          </View>

          {/* Calendar grid */}
          <View style={[styles.grid, { borderColor: colors.border }]}>
            {grid.map((cell, i) => {
              const iso = toISO(
                cell.month === "prev" ? (viewMonth === 0 ? viewYear - 1 : viewYear) :
                cell.month === "next" ? (viewMonth === 11 ? viewYear + 1 : viewYear) : viewYear,
                cell.month === "prev" ? (viewMonth === 0 ? 11 : viewMonth - 1) :
                cell.month === "next" ? (viewMonth === 11 ? 0 : viewMonth + 1) : viewMonth,
                cell.day
              );
              const isToday = iso === todayISO();
              const isSelected = iso === selectedDate;
              const isCurr = cell.month === "curr";
              const dayEvents = eventsByDate[iso] ?? [];
              const dots = dayEvents.slice(0, 3);
              const hasImportant = dayEvents.some((e) => e.important);

              return (
                <TouchableOpacity
                  key={i}
                  style={[
                    styles.cell,
                    { borderColor: colors.border },
                    isSelected && { backgroundColor: colors.secondary },
                  ]}
                  onPress={() => { Haptics.selectionAsync(); setSelectedDate(iso); }}
                  activeOpacity={0.7}
                >
                  <View style={[
                    styles.dayNum,
                    isToday && { backgroundColor: colors.primary },
                  ]}>
                    <Text style={[
                      styles.dayText,
                      { color: isCurr ? (isToday ? "#FFF" : colors.foreground) : colors.mutedForeground },
                      isSelected && !isToday && { color: colors.primary, fontFamily: "Inter_700Bold" },
                    ]}>
                      {cell.day}
                    </Text>
                  </View>
                  {hasImportant && !isToday && (
                    <View style={[styles.importantRing, { borderColor: colors.high }]} />
                  )}
                  <View style={styles.dotRow}>
                    {dots.map((ev, di) => (
                      <View key={di} style={[styles.dot, { backgroundColor: TYPE_CONFIG[ev.type].dot }]} />
                    ))}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Legend */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.legend}>
            {(Object.entries(TYPE_CONFIG) as [EventType, typeof TYPE_CONFIG[EventType]][]).map(([type, cfg]) => (
              <View key={type} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: cfg.dot }]} />
                <Text style={[styles.legendText, { color: colors.mutedForeground }]}>{type}</Text>
              </View>
            ))}
          </ScrollView>

          {/* Selected day events */}
          <View style={styles.daySection}>
            <Text style={[styles.daySectionTitle, { color: colors.foreground }]}>
              {formatDisplayDate(selectedDate)}
            </Text>
            {selectedEvents.length === 0 ? (
              <View style={[styles.emptyDay, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Feather name="sun" size={22} color={colors.mutedForeground} style={{ opacity: 0.4 }} />
                <Text style={[styles.emptyDayText, { color: colors.mutedForeground }]}>No events scheduled</Text>
              </View>
            ) : (
              selectedEvents.map((ev) => {
                const cfg = TYPE_CONFIG[ev.type];
                return (
                  <View key={ev.id} style={[styles.eventCard, { backgroundColor: colors.card, borderColor: colors.border, borderLeftColor: cfg.dot }]}>
                    <View style={[styles.eventIconWrap, { backgroundColor: cfg.bg }]}>
                      <Feather name={cfg.icon} size={16} color={cfg.text} />
                    </View>
                    <View style={styles.eventInfo}>
                      <View style={styles.eventTitleRow}>
                        <Text style={[styles.eventTitle, { color: colors.foreground }]}>{ev.title}</Text>
                        {ev.important && (
                          <View style={[styles.importantBadge, { backgroundColor: "#FEE2E2" }]}>
                            <Feather name="alert-circle" size={10} color="#DC2626" />
                          </View>
                        )}
                      </View>
                      <View style={styles.eventMeta}>
                        {ev.time && (
                          <View style={styles.metaItem}>
                            <Feather name="clock" size={11} color={colors.mutedForeground} />
                            <Text style={[styles.metaText, { color: colors.mutedForeground }]}>{ev.time}</Text>
                          </View>
                        )}
                        {ev.location && (
                          <View style={styles.metaItem}>
                            <Feather name="map-pin" size={11} color={colors.mutedForeground} />
                            <Text style={[styles.metaText, { color: colors.mutedForeground }]} numberOfLines={1}>{ev.location}</Text>
                          </View>
                        )}
                      </View>
                    </View>
                    <View style={[styles.typeBadge, { backgroundColor: cfg.bg }]}>
                      <Text style={[styles.typeText, { color: cfg.text }]}>{ev.type}</Text>
                    </View>
                  </View>
                );
              })
            )}
          </View>

          {/* Important Dates */}
          <View style={styles.daySection}>
            <View style={styles.importantHeader}>
              <Feather name="alert-circle" size={15} color="#DC2626" />
              <Text style={[styles.daySectionTitle, { color: colors.foreground }]}>Important Dates</Text>
            </View>
            {importantDates.map((ev) => {
              const cfg = TYPE_CONFIG[ev.type];
              const until = daysUntil(ev.date);
              const isPast = ev.date < todayISO();
              return (
                <View key={ev.id} style={[styles.importantCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <View style={[styles.importantDateBox, { backgroundColor: isPast ? colors.muted : cfg.bg }]}>
                    <Text style={[styles.importantDay, { color: isPast ? colors.mutedForeground : cfg.text }]}>
                      {new Date(ev.date).getDate()}
                    </Text>
                    <Text style={[styles.importantMonth, { color: isPast ? colors.mutedForeground : cfg.text }]}>
                      {MONTH_NAMES[new Date(ev.date).getMonth()].slice(0, 3)}
                    </Text>
                  </View>
                  <View style={styles.importantInfo}>
                    <Text style={[styles.importantTitle, { color: isPast ? colors.mutedForeground : colors.foreground }]}>{ev.title}</Text>
                    {ev.time && <Text style={[styles.importantTime, { color: colors.mutedForeground }]}>{ev.time}</Text>}
                  </View>
                  <View style={[styles.untilBadge, {
                    backgroundColor: isPast ? colors.muted : ev.date === todayISO() ? colors.primary : cfg.bg,
                  }]}>
                    <Text style={[styles.untilText, {
                      color: isPast ? colors.mutedForeground : ev.date === todayISO() ? "#FFF" : cfg.text,
                    }]}>{until}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        </ScrollView>
      )}

      {tab === "reminders" && (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: bottomPad + 32, gap: 12 }} showsVerticalScrollIndicator={false}>
          {/* Google Calendar sync card */}
          <View style={[styles.syncCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.syncLeft}>
              <View style={[styles.syncIcon, { backgroundColor: "#EDE9FE" }]}>
                <Feather name="refresh-cw" size={18} color="#7C3AED" />
              </View>
              <View>
                <Text style={[styles.syncTitle, { color: colors.foreground }]}>Google Calendar</Text>
                <Text style={[styles.syncSub, { color: colors.mutedForeground }]}>Sync your events & deadlines</Text>
              </View>
            </View>
            <TouchableOpacity
              style={[styles.syncBtn, { backgroundColor: colors.primary }]}
              onPress={() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)}
            >
              <Text style={styles.syncBtnText}>Connect</Text>
            </TouchableOpacity>
          </View>

          <Text style={[styles.remindersLabel, { color: colors.mutedForeground }]}>UPCOMING REMINDERS</Text>

          {upcomingReminders.map((ev) => {
            const cfg = TYPE_CONFIG[ev.type];
            const until = daysUntil(ev.date);
            const isUrgent = ev.type === "Deadline" || ev.important;
            return (
              <View key={ev.id} style={[
                styles.reminderCard,
                { backgroundColor: colors.card, borderColor: isUrgent ? cfg.dot : colors.border },
                isUrgent && { borderWidth: 1.5 },
              ]}>
                <View style={[styles.reminderStripe, { backgroundColor: cfg.dot }]} />
                <View style={[styles.reminderIcon, { backgroundColor: cfg.bg }]}>
                  <Feather name={cfg.icon} size={15} color={cfg.text} />
                </View>
                <View style={styles.reminderInfo}>
                  <Text style={[styles.reminderTitle, { color: colors.foreground }]} numberOfLines={1}>{ev.title}</Text>
                  <View style={styles.reminderMeta}>
                    <Feather name="calendar" size={11} color={colors.mutedForeground} />
                    <Text style={[styles.reminderMetaText, { color: colors.mutedForeground }]}>
                      {new Date(ev.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      {ev.time ? ` · ${ev.time}` : ""}
                    </Text>
                  </View>
                </View>
                <View style={[styles.reminderUntil, { backgroundColor: isUrgent ? cfg.bg : colors.muted }]}>
                  <Text style={[styles.reminderUntilText, { color: isUrgent ? cfg.text : colors.mutedForeground }]}>{until}</Text>
                </View>
              </View>
            );
          })}

          {upcomingReminders.length === 0 && (
            <View style={styles.empty}>
              <Feather name="check-circle" size={32} color={colors.mutedForeground} style={{ opacity: 0.4 }} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No upcoming events</Text>
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  title: { fontSize: 22, fontFamily: "Inter_700Bold" },
  tabPills: { flexDirection: "row", gap: 6 },
  tabPill: { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7 },
  tabPillText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  monthNav: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 14 },
  monthBtn: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  monthLabel: { fontSize: 17, fontFamily: "Inter_700Bold" },
  dowRow: { flexDirection: "row", paddingHorizontal: 12, marginBottom: 4 },
  dowLabel: { flex: 1, textAlign: "center", fontSize: 11, fontFamily: "Inter_600SemiBold" },
  grid: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: 12, borderTopWidth: StyleSheet.hairlineWidth, borderLeftWidth: StyleSheet.hairlineWidth, borderRadius: 16, overflow: "hidden" },
  cell: { width: "14.285714%", minHeight: 52, borderBottomWidth: StyleSheet.hairlineWidth, borderRightWidth: StyleSheet.hairlineWidth, alignItems: "center", paddingTop: 5, paddingBottom: 4, gap: 2 },
  dayNum: { width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  dayText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  importantRing: { position: "absolute", top: 4, width: 26, height: 26, borderRadius: 13, borderWidth: 1.5 },
  dotRow: { flexDirection: "row", gap: 2, height: 6, alignItems: "center" },
  dot: { width: 5, height: 5, borderRadius: 3 },
  legend: { paddingHorizontal: 16, paddingVertical: 10, gap: 12 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 11, fontFamily: "Inter_400Regular" },
  daySection: { padding: 16, gap: 10 },
  daySectionTitle: { fontSize: 15, fontFamily: "Inter_700Bold" },
  importantHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  emptyDay: { borderRadius: 14, borderWidth: 1, padding: 24, alignItems: "center", gap: 8 },
  emptyDayText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  eventCard: { borderRadius: 14, borderWidth: 1, borderLeftWidth: 4, padding: 12, flexDirection: "row", alignItems: "center", gap: 12 },
  eventIconWrap: { width: 38, height: 38, borderRadius: 11, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  eventInfo: { flex: 1, gap: 4 },
  eventTitleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  eventTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", flex: 1 },
  importantBadge: { width: 18, height: 18, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  eventMeta: { flexDirection: "row", gap: 12 },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaText: { fontSize: 11, fontFamily: "Inter_400Regular" },
  typeBadge: { borderRadius: 20, paddingHorizontal: 8, paddingVertical: 4 },
  typeText: { fontSize: 10, fontFamily: "Inter_700Bold" },
  importantCard: { flexDirection: "row", alignItems: "center", borderRadius: 14, borderWidth: 1, padding: 12, gap: 12 },
  importantDateBox: { width: 48, borderRadius: 12, padding: 8, alignItems: "center", flexShrink: 0 },
  importantDay: { fontSize: 20, fontFamily: "Inter_700Bold" },
  importantMonth: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  importantInfo: { flex: 1 },
  importantTitle: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  importantTime: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  untilBadge: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5 },
  untilText: { fontSize: 11, fontFamily: "Inter_700Bold" },
  syncCard: { flexDirection: "row", alignItems: "center", borderRadius: 16, borderWidth: 1, padding: 14, gap: 12 },
  syncLeft: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  syncIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  syncTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  syncSub: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  syncBtn: { borderRadius: 20, paddingHorizontal: 16, paddingVertical: 9 },
  syncBtnText: { color: "#FFF", fontSize: 13, fontFamily: "Inter_700Bold" },
  remindersLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8 },
  reminderCard: { flexDirection: "row", alignItems: "center", borderRadius: 14, borderWidth: 1, overflow: "hidden", gap: 10 },
  reminderStripe: { width: 4, alignSelf: "stretch" },
  reminderIcon: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center", marginVertical: 10, flexShrink: 0 },
  reminderInfo: { flex: 1, paddingVertical: 10, gap: 4 },
  reminderTitle: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  reminderMeta: { flexDirection: "row", alignItems: "center", gap: 5 },
  reminderMetaText: { fontSize: 11, fontFamily: "Inter_400Regular" },
  reminderUntil: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5, marginRight: 10 },
  reminderUntilText: { fontSize: 11, fontFamily: "Inter_700Bold" },
  empty: { alignItems: "center", paddingTop: 40, gap: 10 },
  emptyText: { fontSize: 14, fontFamily: "Inter_500Medium" },
});
