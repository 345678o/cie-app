import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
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
  date: string;
  time?: string;
  location?: string;
  important?: boolean;
}

const TYPE_CONFIG: Record<EventType, { dot: string; bg: string; text: string; icon: React.ComponentProps<typeof Feather>["name"] }> = {
  Task:        { dot: "#7C3AED", bg: "#EDE9FE", text: "#7C3AED", icon: "check-square"  },
  Workshop:    { dot: "#DB2777", bg: "#FCE7F3", text: "#DB2777", icon: "book-open"     },
  Hackathon:   { dot: "#1D4ED8", bg: "#DBEAFE", text: "#1D4ED8", icon: "zap"           },
  Meeting:     { dot: "#B45309", bg: "#FEF3C7", text: "#B45309", icon: "users"         },
  Social:      { dot: "#15803D", bg: "#DCFCE7", text: "#15803D", icon: "coffee"        },
  Competition: { dot: "#0891B2", bg: "#CFFAFE", text: "#0891B2", icon: "award"         },
  Deadline:    { dot: "#DC2626", bg: "#FEE2E2", text: "#DC2626", icon: "alert-circle"  },
};

const TYPES: EventType[] = ["Task","Workshop","Hackathon","Meeting","Social","Competition","Deadline"];

const pad   = (n: number) => String(n).padStart(2, "0");
const toISO = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
const todayISO = () => {
  const t = new Date();
  return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
};

const NOW   = new Date();
const Y     = NOW.getFullYear();
const M     = NOW.getMonth();

const SEED_EVENTS: CalEvent[] = [
  { id:"1",  title:"Monthly All-Hands Meeting",    type:"Meeting",     date:toISO(Y,M,3),  time:"5:30 PM", location:"Conference Room 101" },
  { id:"2",  title:"UI/UX Design Workshop",        type:"Workshop",    date:toISO(Y,M,7),  time:"2:00 PM", location:"Design Lab, Block C",  important:true },
  { id:"3",  title:"Dashboard Design Due",         type:"Deadline",    date:toISO(Y,M,9),  time:"11:59 PM",                                 important:true },
  { id:"4",  title:"Semester Project Submission",  type:"Deadline",    date:toISO(Y,M,10), time:"11:59 PM",                                 important:true },
  { id:"5",  title:"Q2 Hackathon 2025 – Day 1",   type:"Hackathon",   date:toISO(Y,M,14), time:"9:00 AM", location:"Main Auditorium",       important:true },
  { id:"6",  title:"Q2 Hackathon 2025 – Day 2",   type:"Hackathon",   date:toISO(Y,M,15), time:"9:00 AM", location:"Main Auditorium" },
  { id:"7",  title:"Content Team Task Deadline",   type:"Task",        date:toISO(Y,M,17), time:"5:00 PM" },
  { id:"8",  title:"End-of-Semester Celebration",  type:"Social",      date:toISO(Y,M,21), time:"6:00 PM", location:"CIE Lounge" },
  { id:"9",  title:"Inter-College Tech Fest",      type:"Competition", date:toISO(Y,M,24), time:"8:00 AM", location:"Tech University",       important:true },
  { id:"10", title:"Monthly Report Due",           type:"Deadline",    date:toISO(Y,M,30), time:"11:59 PM",                                 important:true },
  { id:"11", title:"Photography Workshop",         type:"Workshop",    date:toISO(Y,M,28), time:"3:00 PM", location:"Studio B" },
  { id:"12", title:"Core Team Weekly Sync",        type:"Meeting",     date:toISO(Y,M,5),  time:"4:00 PM", location:"CIE Room" },
  { id:"13", title:"Core Team Weekly Sync",        type:"Meeting",     date:toISO(Y,M,12), time:"4:00 PM", location:"CIE Room" },
  { id:"14", title:"Core Team Weekly Sync",        type:"Meeting",     date:toISO(Y,M,19), time:"4:00 PM", location:"CIE Room" },
  { id:"15", title:"Landing Page Design Due",      type:"Task",        date:toISO(Y,M,2),  time:"11:59 PM" },
];

const DAYS_OF_WEEK  = ["Su","Mo","Tu","We","Th","Fr","Sa"];
const MONTH_NAMES   = ["January","February","March","April","May","June","July","August","September","October","November","December"];

function buildGrid(year: number, month: number) {
  const firstDay     = new Date(year, month, 1).getDay();
  const daysInMonth  = new Date(year, month + 1, 0).getDate();
  const daysInPrev   = new Date(year, month, 0).getDate();
  const cells: { day: number; month: "prev"|"curr"|"next" }[] = [];
  for (let i = firstDay - 1; i >= 0; i--) cells.push({ day: daysInPrev - i, month: "prev" });
  for (let d = 1; d <= daysInMonth; d++) cells.push({ day: d, month: "curr" });
  const rem = 42 - cells.length;
  for (let d = 1; d <= rem; d++) cells.push({ day: d, month: "next" });
  return cells;
}

function cellISO(cell: { day: number; month: "prev"|"curr"|"next" }, vYear: number, vMonth: number) {
  const y = cell.month === "prev" ? (vMonth === 0  ? vYear - 1 : vYear)
          : cell.month === "next" ? (vMonth === 11 ? vYear + 1 : vYear) : vYear;
  const m = cell.month === "prev" ? (vMonth === 0  ? 11 : vMonth - 1)
          : cell.month === "next" ? (vMonth === 11 ?  0 : vMonth + 1) : vMonth;
  return toISO(y, m, cell.day);
}

function relTime(iso: string, time?: string) {
  const dateStr = time ? `${iso}T${to24(time)}` : iso;
  const target  = new Date(dateStr);
  const diffMs  = target.getTime() - Date.now();
  const diffH   = Math.round(diffMs / 3600000);
  const diffD   = Math.round(diffMs / 86400000);
  if (diffMs < 0)    return null;
  if (diffH <= 1)    return "In < 1 hour";
  if (diffH <= 12)   return `In ${diffH} hours`;
  if (diffH <= 24)   return `Today at ${time ?? ""}`;
  if (diffD === 1)   return `Tomorrow${time ? ` at ${time}` : ""}`;
  return `In ${diffD} days`;
}

function to24(t: string) {
  const m = t.match(/(\d+):(\d+)\s*(AM|PM)/i);
  if (!m) return "00:00:00";
  let h = parseInt(m[1]);
  const min = m[2];
  if (m[3].toUpperCase() === "PM" && h !== 12) h += 12;
  if (m[3].toUpperCase() === "AM" && h === 12) h = 0;
  return `${pad(h)}:${min}:00`;
}

function AnimatedBell({ color }: { color: string }) {
  const angle = useRef(new Animated.Value(0)).current;
  React.useEffect(() => {
    const ring = Animated.sequence([
      Animated.timing(angle, { toValue: 1, duration: 100, useNativeDriver: false }),
      Animated.timing(angle, { toValue:-1, duration: 100, useNativeDriver: false }),
      Animated.timing(angle, { toValue: 1, duration: 100, useNativeDriver: false }),
      Animated.timing(angle, { toValue:-1, duration: 100, useNativeDriver: false }),
      Animated.timing(angle, { toValue: 0, duration: 100, useNativeDriver: false }),
    ]);
    const loop = Animated.loop(Animated.sequence([ring, Animated.delay(4000)]));
    loop.start();
    return () => loop.stop();
  }, []);
  const rotate = angle.interpolate({ inputRange: [-1, 1], outputRange: ["-15deg", "15deg"] });
  return (
    <Animated.View style={{ transform: [{ rotate }] }}>
      <Feather name="bell" size={13} color={color} />
    </Animated.View>
  );
}

function PressCell({ children, onPress, style }: { children: React.ReactNode; onPress: () => void; style?: object }) {
  const scale = useRef(new Animated.Value(1)).current;
  const press  = () => { Animated.spring(scale, { toValue: 0.88, useNativeDriver: false, speed: 40 }).start(); };
  const release = () => { Haptics.selectionAsync(); Animated.spring(scale, { toValue: 1, useNativeDriver: false, speed: 20 }).start(); onPress(); };
  return (
    <Pressable onPressIn={press} onPressOut={release} style={style}>
      <Animated.View style={{ transform: [{ scale }] }}>{children}</Animated.View>
    </Pressable>
  );
}

const BLANK_FORM = { title: "", type: "Task" as EventType, date: "", time: "", location: "", important: false };

export default function CalendarScreen() {
  const colors  = useColors();
  const insets  = useSafeAreaInsets();
  const topPad  = Platform.OS === "web" ? 67 : insets.top;
  const botPad  = Platform.OS === "web" ? 34 : insets.bottom;

  const [viewYear, setViewYear]     = useState(Y);
  const [viewMonth, setViewMonth]   = useState(M);
  const [selected, setSelected]     = useState(todayISO());
  const [tab, setTab]               = useState<"calendar"|"reminders">("calendar");
  const [events, setEvents]         = useState<CalEvent[]>(SEED_EVENTS);
  const [showModal, setShowModal]   = useState(false);
  const [form, setForm]             = useState(BLANK_FORM);
  const fabAnim = useRef(new Animated.Value(1)).current;

  const grid = useMemo(() => buildGrid(viewYear, viewMonth), [viewYear, viewMonth]);

  const eventsByDate = useMemo(() => {
    const map: Record<string, CalEvent[]> = {};
    events.forEach((e) => { if (!map[e.date]) map[e.date] = []; map[e.date].push(e); });
    return map;
  }, [events]);

  const selectedEvents = eventsByDate[selected] ?? [];
  const importantDates = events.filter((e) => e.important).sort((a, b) => a.date.localeCompare(b.date));
  const upcoming = events.filter((e) => e.date >= todayISO()).sort((a, b) => a.date.localeCompare(b.date));

  const prevMonth = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setViewMonth((m) => { if (m === 0) { setViewYear((y) => y - 1); return 11; } return m - 1; });
  }, []);
  const nextMonth = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setViewMonth((m) => { if (m === 11) { setViewYear((y) => y + 1); return 0; } return m + 1; });
  }, []);

  function openModal(preDate?: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setForm({ ...BLANK_FORM, date: preDate ?? selected });
    setShowModal(true);
  }
  function handleCreate() {
    if (!form.title.trim() || !form.date.trim()) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setEvents((prev) => [...prev, {
      id: Date.now().toString(),
      title: form.title.trim(),
      type: form.type,
      date: form.date.trim(),
      time: form.time.trim() || undefined,
      location: form.location.trim() || undefined,
      important: form.important,
    }]);
    setSelected(form.date.trim());
    setShowModal(false);
    setForm(BLANK_FORM);
  }

  function daysUntil(iso: string) {
    const diff = new Date(iso).setHours(0,0,0,0) - new Date().setHours(0,0,0,0);
    const d = Math.round(diff / 86400000);
    if (d === 0) return "Today";
    if (d === 1) return "Tomorrow";
    if (d < 0)  return `${-d}d ago`;
    return `In ${d}d`;
  }

  function pressFab() {
    Animated.sequence([
      Animated.spring(fabAnim, { toValue: 0.88, useNativeDriver: false, speed: 40 }),
      Animated.spring(fabAnim, { toValue: 1,    useNativeDriver: false, speed: 20 }),
    ]).start();
    openModal();
  }

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* ─── Header ─── */}
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <View style={styles.titleRow}>
          <HamburgerButton />
          <Text style={[styles.title, { color: colors.foreground }]}>Calendar</Text>
        </View>
        <View style={styles.headerRight}>
          {/* Tab pills */}
          <View style={[styles.pills, { backgroundColor: colors.muted }]}>
            {(["calendar","reminders"] as const).map((t) => (
              <TouchableOpacity
                key={t}
                style={[styles.pill, tab === t && { backgroundColor: colors.card, shadowColor: "#000", shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 2 }]}
                onPress={() => { Haptics.selectionAsync(); setTab(t); }}
              >
                {t === "reminders"
                  ? <AnimatedBell color={tab === t ? colors.primary : colors.mutedForeground} />
                  : <Feather name="calendar" size={13} color={tab === t ? colors.primary : colors.mutedForeground} />
                }
                <Text style={[styles.pillText, { color: tab === t ? colors.primary : colors.mutedForeground }]}>
                  {t === "calendar" ? "Grid" : "Alerts"}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>

      {/* ─── Calendar tab ─── */}
      {tab === "calendar" && (
        <ScrollView contentContainerStyle={{ paddingBottom: botPad + 96 }} showsVerticalScrollIndicator={false}>
          {/* Month nav */}
          <View style={styles.monthNav}>
            <TouchableOpacity onPress={prevMonth} style={[styles.navBtn, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Feather name="chevron-left" size={18} color={colors.foreground} />
            </TouchableOpacity>
            <View style={styles.monthCenter}>
              <Text style={[styles.monthLabel, { color: colors.foreground }]}>{MONTH_NAMES[viewMonth]}</Text>
              <Text style={[styles.yearLabel, { color: colors.mutedForeground }]}>{viewYear}</Text>
            </View>
            <TouchableOpacity onPress={nextMonth} style={[styles.navBtn, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Feather name="chevron-right" size={18} color={colors.foreground} />
            </TouchableOpacity>
          </View>

          {/* DOW row */}
          <View style={[styles.dowRow, { borderBottomColor: colors.border }]}>
            {DAYS_OF_WEEK.map((d, i) => (
              <Text key={d} style={[styles.dowLabel, { color: i === 0 || i === 6 ? "#DC2626" : colors.mutedForeground }]}>{d}</Text>
            ))}
          </View>

          {/* Grid */}
          <View style={[styles.grid, { borderColor: colors.border }]}>
            {grid.map((cell, i) => {
              const iso      = cellISO(cell, viewYear, viewMonth);
              const isToday  = iso === todayISO();
              const isSel    = iso === selected;
              const isCurr   = cell.month === "curr";
              const dayEvs   = eventsByDate[iso] ?? [];
              const dots     = dayEvs.slice(0, 3);
              const overflow = dayEvs.length - 3;
              const hasImp   = dayEvs.some((e) => e.important);

              return (
                <PressCell
                  key={i}
                  style={[styles.cell, { borderColor: colors.border }, isSel && { backgroundColor: colors.secondary }]}
                  onPress={() => setSelected(iso)}
                >
                  <View>
                    {/* Ring for important */}
                    {hasImp && !isToday && (
                      <View style={[styles.impRing, { borderColor: "#DC2626" }]} />
                    )}
                    {/* Day number */}
                    <View style={[styles.dayCircle, isToday && { backgroundColor: colors.primary }]}>
                      <Text style={[
                        styles.dayNum,
                        { color: !isCurr ? colors.border : isToday ? "#FFF" : isSel ? colors.primary : colors.foreground },
                        isSel && !isToday && { fontFamily: "Inter_700Bold" },
                      ]}>
                        {cell.day}
                      </Text>
                    </View>
                    {/* Dots */}
                    <View style={styles.dotRow}>
                      {dots.map((ev, di) => (
                        <View key={di} style={[styles.dot, { backgroundColor: TYPE_CONFIG[ev.type].dot }]} />
                      ))}
                      {overflow > 0 && (
                        <Text style={[styles.overflow, { color: colors.mutedForeground }]}>+{overflow}</Text>
                      )}
                    </View>
                  </View>
                </PressCell>
              );
            })}
          </View>

          {/* Scrollable legend */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.legend}>
            {(Object.entries(TYPE_CONFIG) as [EventType, typeof TYPE_CONFIG[EventType]][]).map(([type, cfg]) => (
              <View key={type} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: cfg.dot }]} />
                <Text style={[styles.legendLabel, { color: colors.mutedForeground }]}>{type}</Text>
              </View>
            ))}
          </ScrollView>

          {/* ── Selected day ── */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View>
                <Text style={[styles.sectionTitle, { color: colors.foreground }]}>
                  {new Date(selected).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
                </Text>
                {selectedEvents.length > 0 && (
                  <Text style={[styles.sectionSub, { color: colors.mutedForeground }]}>
                    {selectedEvents.length} event{selectedEvents.length > 1 ? "s" : ""}
                  </Text>
                )}
              </View>
              <TouchableOpacity
                style={[styles.addDayBtn, { backgroundColor: colors.primary }]}
                onPress={() => openModal(selected)}
              >
                <Feather name="plus" size={15} color="#FFF" />
                <Text style={styles.addDayBtnText}>New</Text>
              </TouchableOpacity>
            </View>

            {selectedEvents.length === 0 ? (
              <View style={[styles.emptyDay, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Feather name="sun" size={24} color={colors.mutedForeground} style={{ opacity: 0.35 }} />
                <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>Nothing scheduled</Text>
                <TouchableOpacity style={[styles.emptyAddBtn, { borderColor: colors.border }]} onPress={() => openModal(selected)}>
                  <Feather name="plus" size={13} color={colors.primary} />
                  <Text style={[styles.emptyAddBtnText, { color: colors.primary }]}>Add entry</Text>
                </TouchableOpacity>
              </View>
            ) : (
              selectedEvents.map((ev) => {
                const cfg = TYPE_CONFIG[ev.type];
                return (
                  <View key={ev.id} style={[styles.evCard, { backgroundColor: colors.card, borderColor: colors.border, borderLeftColor: cfg.dot }]}>
                    <View style={[styles.evIcon, { backgroundColor: cfg.bg }]}>
                      <Feather name={cfg.icon} size={15} color={cfg.text} />
                    </View>
                    <View style={styles.evInfo}>
                      <View style={styles.evTitleRow}>
                        <Text style={[styles.evTitle, { color: colors.foreground }]}>{ev.title}</Text>
                        {ev.important && <View style={styles.impDot} />}
                      </View>
                      <View style={styles.evMeta}>
                        {ev.time && <><Feather name="clock" size={11} color={colors.mutedForeground} /><Text style={[styles.evMetaText, { color: colors.mutedForeground }]}>{ev.time}</Text></>}
                        {ev.location && <><Feather name="map-pin" size={11} color={colors.mutedForeground} /><Text style={[styles.evMetaText, { color: colors.mutedForeground }]} numberOfLines={1}>{ev.location}</Text></>}
                      </View>
                    </View>
                    <View style={[styles.evType, { backgroundColor: cfg.bg }]}>
                      <Text style={[styles.evTypeText, { color: cfg.text }]}>{ev.type}</Text>
                    </View>
                  </View>
                );
              })
            )}
          </View>

          {/* ── Important Dates ── */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.impTitleRow}>
                <Feather name="alert-circle" size={14} color="#DC2626" />
                <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Important Dates</Text>
              </View>
            </View>
            {importantDates.map((ev) => {
              const cfg    = TYPE_CONFIG[ev.type];
              const until  = daysUntil(ev.date);
              const isPast = ev.date < todayISO();
              const d      = new Date(ev.date);
              return (
                <TouchableOpacity
                  key={ev.id}
                  style={[styles.impCard, { backgroundColor: colors.card, borderColor: isPast ? colors.border : cfg.dot }]}
                  onPress={() => { setSelected(ev.date); Haptics.selectionAsync(); }}
                  activeOpacity={0.75}
                >
                  {/* Large date graphic */}
                  <View style={[styles.impDateBlock, { backgroundColor: isPast ? colors.muted : cfg.bg }]}>
                    <Text style={[styles.impDateDay, { color: isPast ? colors.mutedForeground : cfg.text }]}>{d.getDate()}</Text>
                    <Text style={[styles.impDateMon, { color: isPast ? colors.mutedForeground : cfg.text }]}>
                      {MONTH_NAMES[d.getMonth()].slice(0, 3).toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.impInfo}>
                    <Text style={[styles.impTitle, { color: isPast ? colors.mutedForeground : colors.foreground }]}>{ev.title}</Text>
                    <View style={styles.impMeta}>
                      <View style={[styles.evType, { backgroundColor: isPast ? colors.muted : cfg.bg }]}>
                        <Text style={[styles.evTypeText, { color: isPast ? colors.mutedForeground : cfg.text }]}>{ev.type}</Text>
                      </View>
                      {ev.time && <Text style={[styles.impTime, { color: colors.mutedForeground }]}>{ev.time}</Text>}
                    </View>
                  </View>
                  <View style={[styles.untilChip, {
                    backgroundColor: isPast ? colors.muted : ev.date === todayISO() ? colors.primary : cfg.bg,
                  }]}>
                    <Text style={[styles.untilText, {
                      color: isPast ? colors.mutedForeground : ev.date === todayISO() ? "#FFF" : cfg.text,
                    }]}>{until}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>
      )}

      {/* ─── Reminders / Alerts tab ─── */}
      {tab === "reminders" && (
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: botPad + 96, gap: 14 }} showsVerticalScrollIndicator={false}>
          {/* Google Calendar sync */}
          <View style={[styles.syncCard, { backgroundColor: "#EDE9FE", borderColor: "#C4B5FD" }]}>
            <View style={[styles.syncIconWrap, { backgroundColor: colors.primary }]}>
              <Feather name="refresh-cw" size={18} color="#FFF" />
            </View>
            <View style={styles.syncInfo}>
              <Text style={[styles.syncTitle, { color: "#3B0764" }]}>Google Calendar Sync</Text>
              <View style={[styles.syncStatusRow]}>
                <View style={[styles.syncDot, { backgroundColor: "#F59E0B" }]} />
                <Text style={[styles.syncStatus, { color: "#78350F" }]}>Not connected · OAuth ready</Text>
              </View>
            </View>
            <TouchableOpacity
              style={[styles.syncBtn, { backgroundColor: colors.primary }]}
              onPress={() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)}
            >
              <Text style={styles.syncBtnText}>Connect</Text>
            </TouchableOpacity>
          </View>

          <Text style={[styles.alertsLabel, { color: colors.mutedForeground }]}>UPCOMING ALERTS</Text>

          {upcoming.map((ev) => {
            const cfg      = TYPE_CONFIG[ev.type];
            const rel      = relTime(ev.date, ev.time);
            const until    = daysUntil(ev.date);
            const isUrgent = ev.type === "Deadline" || !!ev.important;
            const label    = rel ?? until;

            return (
              <TouchableOpacity
                key={ev.id}
                style={[styles.alertCard, { backgroundColor: colors.card, borderColor: isUrgent ? cfg.dot : colors.border }, isUrgent && { borderWidth: 1.5 }]}
                onPress={() => { setSelected(ev.date); setTab("calendar"); Haptics.selectionAsync(); }}
                activeOpacity={0.8}
              >
                {/* Coloured left stripe */}
                <View style={[styles.alertStripe, { backgroundColor: cfg.dot }]} />
                <View style={[styles.alertIcon, { backgroundColor: cfg.bg }]}>
                  <Feather name={cfg.icon} size={15} color={cfg.text} />
                </View>
                <View style={styles.alertInfo}>
                  <Text style={[styles.alertTitle, { color: colors.foreground }]} numberOfLines={1}>{ev.title}</Text>
                  <View style={styles.alertMeta}>
                    <Feather name="calendar" size={11} color={colors.mutedForeground} />
                    <Text style={[styles.alertMetaText, { color: colors.mutedForeground }]}>
                      {new Date(ev.date).toLocaleDateString("en-US", { month:"short", day:"numeric" })}{ev.time ? ` · ${ev.time}` : ""}
                    </Text>
                  </View>
                </View>
                <View style={[styles.alertBadge, { backgroundColor: isUrgent ? cfg.bg : colors.muted }]}>
                  <Text style={[styles.alertBadgeText, { color: isUrgent ? cfg.text : colors.mutedForeground }]}>{label}</Text>
                </View>
              </TouchableOpacity>
            );
          })}

          {upcoming.length === 0 && (
            <View style={styles.emptyAlerts}>
              <Feather name="check-circle" size={32} color={colors.mutedForeground} style={{ opacity: 0.35 }} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No upcoming events</Text>
            </View>
          )}
        </ScrollView>
      )}

      {/* ─── FAB ─── */}
      <Animated.View style={[styles.fab, { transform: [{ scale: fabAnim }] }]}>
        <TouchableOpacity style={[styles.fabBtn, { backgroundColor: colors.primary }]} onPress={pressFab} activeOpacity={0.85}>
          <Feather name="plus" size={24} color="#FFF" />
        </TouchableOpacity>
      </Animated.View>

      {/* ─── New Entry Modal ─── */}
      <Modal visible={showModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowModal(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <View style={[styles.modal, { backgroundColor: colors.background }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <TouchableOpacity onPress={() => setShowModal(false)}>
                <Text style={[styles.modalCancel, { color: colors.mutedForeground }]}>Cancel</Text>
              </TouchableOpacity>
              <Text style={[styles.modalTitle, { color: colors.foreground }]}>New Entry</Text>
              <TouchableOpacity onPress={handleCreate} disabled={!form.title.trim() || !form.date.trim()}>
                <Text style={[styles.modalSave, { color: form.title.trim() && form.date.trim() ? colors.primary : colors.mutedForeground }]}>Add</Text>
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={{ padding: 20, gap: 18 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {/* Title */}
              <View>
                <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>TITLE</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
                  placeholder="Event or task name..."
                  placeholderTextColor={colors.mutedForeground}
                  value={form.title}
                  onChangeText={(v) => setForm({ ...form, title: v })}
                  autoFocus
                />
              </View>

              {/* Type selector */}
              <View>
                <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>TYPE</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  {TYPES.map((t) => {
                    const cfg    = TYPE_CONFIG[t];
                    const active = form.type === t;
                    return (
                      <TouchableOpacity
                        key={t}
                        style={[styles.typeChip, { backgroundColor: active ? cfg.bg : colors.muted, borderColor: active ? cfg.dot : "transparent", borderWidth: 1.5 }]}
                        onPress={() => { Haptics.selectionAsync(); setForm({ ...form, type: t }); }}
                      >
                        <Feather name={cfg.icon} size={13} color={active ? cfg.text : colors.mutedForeground} />
                        <Text style={[styles.typeChipText, { color: active ? cfg.text : colors.mutedForeground }]}>{t}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>

              {/* Date + Time */}
              <View style={{ flexDirection: "row", gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>DATE (YYYY-MM-DD)</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
                    placeholder={toISO(Y, M, new Date().getDate())}
                    placeholderTextColor={colors.mutedForeground}
                    value={form.date}
                    onChangeText={(v) => setForm({ ...form, date: v })}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>TIME</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
                    placeholder="2:00 PM"
                    placeholderTextColor={colors.mutedForeground}
                    value={form.time}
                    onChangeText={(v) => setForm({ ...form, time: v })}
                  />
                </View>
              </View>

              {/* Location */}
              <View>
                <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>LOCATION (OPTIONAL)</Text>
                <TextInput
                  style={[styles.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
                  placeholder="Room, building, or online"
                  placeholderTextColor={colors.mutedForeground}
                  value={form.location}
                  onChangeText={(v) => setForm({ ...form, location: v })}
                />
              </View>

              {/* Important toggle */}
              <View style={[styles.importantRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={[styles.impToggleIcon, { backgroundColor: "#FEE2E2" }]}>
                  <Feather name="alert-circle" size={16} color="#DC2626" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.impToggleLabel, { color: colors.foreground }]}>Mark as Important</Text>
                  <Text style={[styles.impToggleSub, { color: colors.mutedForeground }]}>Shows a red ring on the calendar grid</Text>
                </View>
                <Switch
                  value={form.important}
                  onValueChange={(v) => { Haptics.selectionAsync(); setForm({ ...form, important: v }); }}
                  trackColor={{ false: "#E7E5E4", true: "#FCA5A5" }}
                  thumbColor={form.important ? "#DC2626" : "#FFFFFF"}
                  ios_backgroundColor="#E7E5E4"
                />
              </View>

              {/* Preview chip */}
              {form.title.trim() && (
                <View style={[styles.preview, { backgroundColor: TYPE_CONFIG[form.type].bg, borderColor: TYPE_CONFIG[form.type].dot }]}>
                  <Feather name={TYPE_CONFIG[form.type].icon} size={14} color={TYPE_CONFIG[form.type].text} />
                  <Text style={[styles.previewText, { color: TYPE_CONFIG[form.type].text }]} numberOfLines={1}>{form.title}</Text>
                  {form.important && <View style={styles.impDot} />}
                </View>
              )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  titleRow:    { flexDirection: "row", alignItems: "center", gap: 10 },
  title:       { fontSize: 22, fontFamily: "Inter_700Bold" },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 10 },
  pills:       { flexDirection: "row", borderRadius: 22, padding: 3, gap: 2 },
  pill:        { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7 },
  pillText:    { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  monthNav:    { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 14 },
  navBtn:      { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center", borderWidth: 1 },
  monthCenter: { alignItems: "center" },
  monthLabel:  { fontSize: 17, fontFamily: "Inter_700Bold" },
  yearLabel:   { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 1 },
  dowRow:      { flexDirection: "row", paddingHorizontal: 12, paddingBottom: 6, borderBottomWidth: StyleSheet.hairlineWidth },
  dowLabel:    { flex: 1, textAlign: "center", fontSize: 11, fontFamily: "Inter_600SemiBold" },
  grid: {
    flexDirection: "row", flexWrap: "wrap",
    marginHorizontal: 12,
    borderTopWidth: StyleSheet.hairlineWidth, borderLeftWidth: StyleSheet.hairlineWidth,
    borderRadius: 16, overflow: "hidden",
  },
  cell:       { width:"14.285714%", minHeight: 54, borderBottomWidth:StyleSheet.hairlineWidth, borderRightWidth:StyleSheet.hairlineWidth, alignItems:"center", paddingTop:5, paddingBottom:3 },
  dayCircle:  { width:26, height:26, borderRadius:13, alignItems:"center", justifyContent:"center" },
  dayNum:     { fontSize:12, fontFamily:"Inter_500Medium" },
  impRing:    { position:"absolute", top:0, left:0, right:0, bottom:0, width:26, height:26, borderRadius:13, borderWidth:1.5 },
  dotRow:     { flexDirection:"row", gap:2, marginTop:2, alignItems:"center", height:7 },
  dot:        { width:5, height:5, borderRadius:3 },
  overflow:   { fontSize:8, fontFamily:"Inter_700Bold" },
  legend:     { paddingHorizontal:16, paddingVertical:10, gap:12 },
  legendItem: { flexDirection:"row", alignItems:"center", gap:5 },
  legendDot:  { width:8, height:8, borderRadius:4 },
  legendLabel:{ fontSize:11, fontFamily:"Inter_400Regular" },
  section:    { padding:16, gap:10 },
  sectionHeader:{ flexDirection:"row", alignItems:"center", justifyContent:"space-between", marginBottom:4 },
  sectionTitle: { fontSize:15, fontFamily:"Inter_700Bold" },
  sectionSub:   { fontSize:11, fontFamily:"Inter_400Regular", marginTop:2 },
  impTitleRow:  { flexDirection:"row", alignItems:"center", gap:6 },
  addDayBtn:    { flexDirection:"row", alignItems:"center", gap:5, borderRadius:20, paddingHorizontal:14, paddingVertical:8 },
  addDayBtnText:{ color:"#FFF", fontSize:13, fontFamily:"Inter_700Bold" },
  emptyDay:     { borderRadius:14, borderWidth:1, padding:28, alignItems:"center", gap:10 },
  emptyText:    { fontSize:14, fontFamily:"Inter_400Regular" },
  emptyAddBtn:  { flexDirection:"row", alignItems:"center", gap:6, borderRadius:20, borderWidth:1, paddingHorizontal:14, paddingVertical:8 },
  emptyAddBtnText:{ fontSize:13, fontFamily:"Inter_600SemiBold" },
  evCard:     { borderRadius:14, borderWidth:1, borderLeftWidth:4, padding:12, flexDirection:"row", alignItems:"center", gap:12 },
  evIcon:     { width:36, height:36, borderRadius:10, alignItems:"center", justifyContent:"center", flexShrink:0 },
  evInfo:     { flex:1, gap:4 },
  evTitleRow: { flexDirection:"row", alignItems:"center", gap:6 },
  evTitle:    { fontSize:14, fontFamily:"Inter_600SemiBold", flex:1 },
  impDot:     { width:8, height:8, borderRadius:4, backgroundColor:"#DC2626", flexShrink:0 },
  evMeta:     { flexDirection:"row", gap:8, alignItems:"center" },
  evMetaText: { fontSize:11, fontFamily:"Inter_400Regular" },
  evType:     { borderRadius:20, paddingHorizontal:8, paddingVertical:3 },
  evTypeText: { fontSize:10, fontFamily:"Inter_700Bold" },
  impCard:    { flexDirection:"row", alignItems:"center", borderRadius:16, borderWidth:1.5, padding:12, gap:12 },
  impDateBlock:{ width:52, borderRadius:14, paddingVertical:8, alignItems:"center", flexShrink:0 },
  impDateDay: { fontSize:24, fontFamily:"Inter_700Bold", lineHeight:28 },
  impDateMon: { fontSize:10, fontFamily:"Inter_700Bold", letterSpacing:0.5 },
  impInfo:    { flex:1, gap:5 },
  impTitle:   { fontSize:13, fontFamily:"Inter_600SemiBold" },
  impMeta:    { flexDirection:"row", alignItems:"center", gap:8 },
  impTime:    { fontSize:11, fontFamily:"Inter_400Regular" },
  untilChip:  { borderRadius:20, paddingHorizontal:10, paddingVertical:5 },
  untilText:  { fontSize:11, fontFamily:"Inter_700Bold" },
  syncCard:   { flexDirection:"row", alignItems:"center", borderRadius:16, borderWidth:1.5, padding:14, gap:12 },
  syncIconWrap:{ width:42, height:42, borderRadius:12, alignItems:"center", justifyContent:"center" },
  syncInfo:   { flex:1, gap:4 },
  syncTitle:  { fontSize:14, fontFamily:"Inter_700Bold" },
  syncStatusRow:{ flexDirection:"row", alignItems:"center", gap:6 },
  syncDot:    { width:6, height:6, borderRadius:3 },
  syncStatus: { fontSize:11, fontFamily:"Inter_500Medium" },
  syncBtn:    { borderRadius:20, paddingHorizontal:16, paddingVertical:9 },
  syncBtnText:{ color:"#FFF", fontSize:13, fontFamily:"Inter_700Bold" },
  alertsLabel:{ fontSize:11, fontFamily:"Inter_600SemiBold", letterSpacing:0.8 },
  alertCard:  { flexDirection:"row", alignItems:"center", borderRadius:14, borderWidth:1, overflow:"hidden", gap:10 },
  alertStripe:{ width:4, alignSelf:"stretch" },
  alertIcon:  { width:36, height:36, borderRadius:10, alignItems:"center", justifyContent:"center", marginVertical:10, flexShrink:0 },
  alertInfo:  { flex:1, paddingVertical:10, gap:4 },
  alertTitle: { fontSize:13, fontFamily:"Inter_600SemiBold" },
  alertMeta:  { flexDirection:"row", alignItems:"center", gap:5 },
  alertMetaText:{ fontSize:11, fontFamily:"Inter_400Regular" },
  alertBadge: { borderRadius:20, paddingHorizontal:10, paddingVertical:5, marginRight:10 },
  alertBadgeText:{ fontSize:11, fontFamily:"Inter_700Bold" },
  emptyAlerts:{ alignItems:"center", paddingTop:50, gap:10 },
  fab:        { position:"absolute", bottom:32, right:24 },
  fabBtn:     { width:58, height:58, borderRadius:29, alignItems:"center", justifyContent:"center", shadowColor:"#7C3AED", shadowOpacity:0.35, shadowRadius:12, shadowOffset:{ width:0, height:4 }, elevation:8 },
  modal:      { flex:1 },
  modalHeader:{ flexDirection:"row", alignItems:"center", justifyContent:"space-between", paddingHorizontal:20, paddingVertical:16, borderBottomWidth:StyleSheet.hairlineWidth },
  modalTitle: { fontSize:16, fontFamily:"Inter_700Bold" },
  modalCancel:{ fontSize:15, fontFamily:"Inter_400Regular" },
  modalSave:  { fontSize:15, fontFamily:"Inter_700Bold" },
  fieldLabel: { fontSize:11, fontFamily:"Inter_600SemiBold", letterSpacing:0.8, marginBottom:8 },
  input:      { borderRadius:12, borderWidth:1, paddingHorizontal:14, paddingVertical:12, fontSize:15, fontFamily:"Inter_400Regular" },
  typeChip:   { flexDirection:"row", alignItems:"center", gap:6, borderRadius:20, paddingHorizontal:12, paddingVertical:8 },
  typeChipText:{ fontSize:12, fontFamily:"Inter_600SemiBold" },
  importantRow:{ flexDirection:"row", alignItems:"center", borderRadius:14, borderWidth:1, padding:14, gap:12 },
  impToggleIcon:{ width:36, height:36, borderRadius:10, alignItems:"center", justifyContent:"center" },
  impToggleLabel:{ fontSize:14, fontFamily:"Inter_600SemiBold" },
  impToggleSub:{ fontSize:11, fontFamily:"Inter_400Regular", marginTop:2 },
  preview:    { flexDirection:"row", alignItems:"center", gap:8, borderRadius:12, borderWidth:1, paddingHorizontal:14, paddingVertical:10 },
  previewText:{ fontSize:14, fontFamily:"Inter_600SemiBold", flex:1 },
});
