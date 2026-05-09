import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HamburgerButton } from "@/components/HamburgerButton";
import { useNotifications } from "@/context/NotificationContext";
import { useUser } from "@/context/UserContext";
import { useColors } from "@/hooks/useColors";

type EventCategory = "Workshop" | "Hackathon" | "Meeting" | "Social" | "Competition";

interface CIEEvent {
  id: string;
  title: string;
  description: string;
  category: EventCategory;
  date: string;
  time: string;
  location: string;
  organizer: string;
  rsvps: string[];
  maxAttendees: number;
}

const CAT_CONFIG: Record<EventCategory, { bg: string; text: string; icon: React.ComponentProps<typeof Feather>["name"] }> = {
  Workshop:    { bg: "#EDE9FE", text: "#7C3AED", icon: "book-open" },
  Hackathon:   { bg: "#DBEAFE", text: "#1D4ED8", icon: "zap" },
  Meeting:     { bg: "#FEF3C7", text: "#B45309", icon: "users" },
  Social:      { bg: "#DCFCE7", text: "#15803D", icon: "coffee" },
  Competition: { bg: "#FEE2E2", text: "#DC2626", icon: "award" },
};

const today = new Date();
const addDays = (n: number) => {
  const d = new Date(today);
  d.setDate(d.getDate() + n);
  return d.toISOString().split("T")[0];
};

const SAMPLE_EVENTS: CIEEvent[] = [
  {
    id: "1",
    title: "Q2 Hackathon 2025",
    description: "48-hour hackathon open to all CIE members. Build something that solves a real campus problem. Teams of 2–4. Top 3 teams win prizes and get mentorship from industry professionals.",
    category: "Hackathon",
    date: addDays(14),
    time: "9:00 AM",
    location: "Main Auditorium, Block A",
    organizer: "Core & Events",
    rsvps: ["Casey Wong", "Maya Sharma"],
    maxAttendees: 60,
  },
  {
    id: "2",
    title: "UI/UX Design Workshop",
    description: "A hands-on workshop covering Figma fundamentals, design systems, and prototyping best practices. Led by Jordan Lee from CIE Studio.",
    category: "Workshop",
    date: addDays(7),
    time: "2:00 PM",
    location: "Design Lab, Block C",
    organizer: "CIE Studio",
    rsvps: ["Rohan Gupta", "Kabir Singh", "Isha Reddy"],
    maxAttendees: 30,
  },
  {
    id: "3",
    title: "Monthly All-Hands Meeting",
    description: "Monthly team sync for all CIE members. Review of last month's progress, upcoming events, and Q&A with the admin team. Attendance is mandatory for all verticals.",
    category: "Meeting",
    date: addDays(3),
    time: "5:30 PM",
    location: "Conference Room 101",
    organizer: "Operations & Finance",
    rsvps: ["Arjun Kapoor", "Sneha Patel", "Jordan Lee", "Priya Nair", "Dev Mehta"],
    maxAttendees: 50,
  },
  {
    id: "4",
    title: "End-of-Semester Celebration",
    description: "Celebrate the achievements of this semester with the whole CIE family. Food, games, and shoutouts to top contributors!",
    category: "Social",
    date: addDays(21),
    time: "6:00 PM",
    location: "CIE Lounge",
    organizer: "Core & Events",
    rsvps: [],
    maxAttendees: 80,
  },
  {
    id: "5",
    title: "Inter-College Tech Fest",
    description: "CIE is sending a delegation to the regional tech fest. Selected members will represent us in app development, design, and innovation challenges.",
    category: "Competition",
    date: addDays(30),
    time: "8:00 AM",
    location: "Tech University Campus",
    organizer: "Arjun Kapoor",
    rsvps: ["Sneha Patel"],
    maxAttendees: 10,
  },
];

function formatDate(iso: string) {
  const d = new Date(iso);
  const day = d.getDate();
  const month = d.toLocaleDateString("en-US", { month: "short" });
  const weekday = d.toLocaleDateString("en-US", { weekday: "short" });
  return { day, month, weekday };
}

function daysUntil(iso: string) {
  const diff = new Date(iso).getTime() - Date.now();
  const d = Math.ceil(diff / 86400000);
  if (d === 0) return "Today";
  if (d === 1) return "Tomorrow";
  return `In ${d} days`;
}

const CATEGORIES: EventCategory[] = ["Workshop", "Hackathon", "Meeting", "Social", "Competition"];

export default function EventsScreen() {
  const colors = useColors();
  const { user, isAdmin, isLead } = useUser();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const { addNotification } = useNotifications();

  const [events, setEvents] = useState<CIEEvent[]>(SAMPLE_EVENTS);
  const [filter, setFilter] = useState<EventCategory | "All">("All");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [reminders, setReminders] = useState<Set<string>>(new Set());
  const [form, setForm] = useState({ title: "", description: "", category: "Workshop" as EventCategory, date: "", time: "", location: "" });

  const canCreate = isAdmin || isLead;

  function toggleReminder(event: CIEEvent) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setReminders((prev) => {
      const next = new Set(prev);
      if (next.has(event.id)) {
        next.delete(event.id);
      } else {
        next.add(event.id);
        addNotification({
          type: "event",
          title: `Reminder set: ${event.title}`,
          body: `${daysUntil(event.date)} · ${event.time} · ${event.location}`,
          href: "/events",
        });
      }
      return next;
    });
  }

  const filtered = filter === "All" ? events : events.filter((e) => e.category === filter);

  function toggleRSVP(eventId: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setEvents((prev) =>
      prev.map((e) => {
        if (e.id !== eventId) return e;
        const hasRSVP = e.rsvps.includes(user.name);
        return {
          ...e,
          rsvps: hasRSVP ? e.rsvps.filter((r) => r !== user.name) : [...e.rsvps, user.name],
        };
      })
    );
  }

  function handleCreate() {
    if (!form.title.trim() || !form.date.trim()) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const newEvent: CIEEvent = {
      id: Date.now().toString(),
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category,
      date: form.date.trim(),
      time: form.time.trim() || "TBD",
      location: form.location.trim() || "TBD",
      organizer: user.name,
      rsvps: [],
      maxAttendees: 50,
    };
    setEvents([newEvent, ...events]);
    setForm({ title: "", description: "", category: "Workshop", date: "", time: "", location: "" });
    setShowModal(false);
  }

  function confirmDelete(id: string, title: string) {
    const remove = () => setEvents((prev) => prev.filter((e) => e.id !== id));
    if (Platform.OS === "web") {
      if (window.confirm(`Delete "${title}"?`)) remove();
      return;
    }
    Alert.alert("Delete Event", `Remove "${title}"?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: remove },
    ]);
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <View style={styles.titleRow}>
          <HamburgerButton />
          <Text style={[styles.title, { color: colors.foreground }]}>Events</Text>
        </View>
        {canCreate && (
          <TouchableOpacity
            style={[styles.addBtn, { backgroundColor: colors.primary }]}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); setShowModal(true); }}
          >
            <Feather name="plus" size={18} color="#FFF" />
          </TouchableOpacity>
        )}
      </View>

      {/* Category filter */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
        {(["All", ...CATEGORIES] as (EventCategory | "All")[]).map((c) => {
          const active = filter === c;
          const cfg = c !== "All" ? CAT_CONFIG[c] : null;
          return (
            <TouchableOpacity
              key={c}
              style={[
                styles.filterChip,
                { backgroundColor: active ? (cfg?.bg ?? colors.primary) : colors.card, borderColor: active ? (cfg?.text ?? colors.primary) : colors.border },
              ]}
              onPress={() => { Haptics.selectionAsync(); setFilter(c); }}
            >
              {c !== "All" && cfg && <Feather name={cfg.icon} size={12} color={active ? cfg.text : colors.mutedForeground} />}
              <Text style={[styles.filterText, { color: active ? (cfg?.text ?? colors.primary) : colors.mutedForeground }]}>{c}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <FlatList
        data={filtered}
        keyExtractor={(e) => e.id}
        contentContainerStyle={{ padding: 16, paddingBottom: bottomPad + 32, gap: 12 }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="calendar" size={36} color={colors.mutedForeground} style={{ opacity: 0.4 }} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No events found</Text>
          </View>
        }
        renderItem={({ item }) => {
          const cat = CAT_CONFIG[item.category];
          const { day, month, weekday } = formatDate(item.date);
          const until = daysUntil(item.date);
          const isOpen = expanded === item.id;
          const hasRSVP = item.rsvps.includes(user.name);
          const full = item.rsvps.length >= item.maxAttendees;

          return (
            <TouchableOpacity
              style={[styles.card, { backgroundColor: colors.card, borderColor: isOpen ? colors.primary : colors.border, borderWidth: isOpen ? 1.5 : 1 }]}
              onPress={() => { Haptics.selectionAsync(); setExpanded(isOpen ? null : item.id); }}
              activeOpacity={0.88}
            >
              <View style={styles.cardRow}>
                {/* Date block */}
                <View style={[styles.dateBlock, { backgroundColor: cat.bg }]}>
                  <Text style={[styles.dateDay, { color: cat.text }]}>{day}</Text>
                  <Text style={[styles.dateMonth, { color: cat.text }]}>{month}</Text>
                  <Text style={[styles.dateWeekday, { color: cat.text }]}>{weekday}</Text>
                </View>

                <View style={styles.cardInfo}>
                  <View style={styles.catRow}>
                    <View style={[styles.catBadge, { backgroundColor: cat.bg }]}>
                      <Feather name={cat.icon} size={10} color={cat.text} />
                      <Text style={[styles.catText, { color: cat.text }]}>{item.category}</Text>
                    </View>
                    <Text style={[styles.untilText, { color: colors.mutedForeground }]}>{until}</Text>
                  </View>
                  <Text style={[styles.eventTitle, { color: colors.foreground }]} numberOfLines={2}>{item.title}</Text>
                  <View style={styles.metaRow}>
                    <Feather name="map-pin" size={11} color={colors.mutedForeground} />
                    <Text style={[styles.metaText, { color: colors.mutedForeground }]} numberOfLines={1}>{item.location}</Text>
                  </View>
                </View>

                <Feather name={isOpen ? "chevron-up" : "chevron-down"} size={16} color={colors.mutedForeground} />
              </View>

              {isOpen && (
                <View style={[styles.expanded, { borderTopColor: colors.border }]}>
                  <Text style={[styles.description, { color: colors.mutedForeground }]}>{item.description}</Text>

                  <View style={styles.detailsGrid}>
                    <View style={styles.detailRow}>
                      <Feather name="clock" size={13} color={colors.mutedForeground} />
                      <Text style={[styles.detailText, { color: colors.foreground }]}>{item.time}</Text>
                    </View>
                    <View style={styles.detailRow}>
                      <Feather name="user" size={13} color={colors.mutedForeground} />
                      <Text style={[styles.detailText, { color: colors.foreground }]}>{item.organizer}</Text>
                    </View>
                  </View>

                  {/* RSVP bar */}
                  <View style={[styles.rsvpBar, { backgroundColor: colors.muted }]}>
                    <View style={styles.rsvpLeft}>
                      <Feather name="check-circle" size={13} color={colors.primary} />
                      <Text style={[styles.rsvpCount, { color: colors.foreground }]}>
                        {item.rsvps.length} / {item.maxAttendees} RSVPs
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={[
                        styles.rsvpBtn,
                        {
                          backgroundColor: hasRSVP ? colors.lowBg : full ? colors.muted : colors.primary,
                          borderColor: hasRSVP ? colors.low : "transparent",
                          borderWidth: hasRSVP ? 1 : 0,
                        },
                      ]}
                      onPress={() => toggleRSVP(item.id)}
                      disabled={full && !hasRSVP}
                    >
                      <Feather name={hasRSVP ? "check" : full ? "x" : "plus"} size={13} color={hasRSVP ? colors.low : full ? colors.mutedForeground : "#FFF"} />
                      <Text style={[styles.rsvpBtnText, { color: hasRSVP ? colors.low : full ? colors.mutedForeground : "#FFF" }]}>
                        {hasRSVP ? "Going" : full ? "Full" : "RSVP"}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* Reminder toggle */}
                  <TouchableOpacity
                    style={[
                      styles.reminderBtn,
                      {
                        backgroundColor: reminders.has(item.id) ? "#EDE9FE" : colors.muted,
                        borderColor: reminders.has(item.id) ? "#7C3AED" : "transparent",
                        borderWidth: reminders.has(item.id) ? 1.5 : 0,
                      },
                    ]}
                    onPress={() => toggleReminder(item)}
                  >
                    <Feather
                      name={reminders.has(item.id) ? "bell" : "bell-off"}
                      size={13}
                      color={reminders.has(item.id) ? "#7C3AED" : colors.mutedForeground}
                    />
                    <Text style={[
                      styles.reminderBtnText,
                      { color: reminders.has(item.id) ? "#7C3AED" : colors.mutedForeground },
                    ]}>
                      {reminders.has(item.id) ? "Reminder set" : "Remind me"}
                    </Text>
                  </TouchableOpacity>

                  {isAdmin && (
                    <TouchableOpacity
                      style={[styles.deleteBtn, { backgroundColor: colors.highBg }]}
                      onPress={() => confirmDelete(item.id, item.title)}
                    >
                      <Feather name="trash-2" size={13} color={colors.high} />
                      <Text style={[styles.deleteBtnText, { color: colors.high }]}>Delete Event</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </TouchableOpacity>
          );
        }}
      />

      {/* Create Event Modal */}
      {canCreate && (
        <Modal visible={showModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowModal(false)}>
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
            <View style={[styles.modal, { backgroundColor: colors.background }]}>
              <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
                <TouchableOpacity onPress={() => setShowModal(false)}>
                  <Text style={[styles.modalCancel, { color: colors.mutedForeground }]}>Cancel</Text>
                </TouchableOpacity>
                <Text style={[styles.modalTitle, { color: colors.foreground }]}>New Event</Text>
                <TouchableOpacity onPress={handleCreate} disabled={!form.title.trim() || !form.date.trim()}>
                  <Text style={[styles.modalSave, { color: form.title.trim() && form.date.trim() ? colors.primary : colors.mutedForeground }]}>Create</Text>
                </TouchableOpacity>
              </View>
              <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }} showsVerticalScrollIndicator={false}>
                {[
                  { label: "TITLE", key: "title", placeholder: "Event name" },
                  { label: "DATE (YYYY-MM-DD)", key: "date", placeholder: "e.g. 2025-06-14" },
                  { label: "TIME", key: "time", placeholder: "e.g. 9:00 AM" },
                  { label: "LOCATION", key: "location", placeholder: "Venue or online link" },
                ].map((f) => (
                  <View key={f.key}>
                    <Text style={[styles.label, { color: colors.mutedForeground }]}>{f.label}</Text>
                    <TextInput
                      style={[styles.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
                      placeholder={f.placeholder}
                      placeholderTextColor={colors.mutedForeground}
                      value={(form as any)[f.key]}
                      onChangeText={(v) => setForm({ ...form, [f.key]: v })}
                    />
                  </View>
                ))}
                <View>
                  <Text style={[styles.label, { color: colors.mutedForeground }]}>DESCRIPTION</Text>
                  <TextInput
                    style={[styles.input, styles.textArea, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
                    placeholder="Describe the event..."
                    placeholderTextColor={colors.mutedForeground}
                    value={form.description}
                    onChangeText={(v) => setForm({ ...form, description: v })}
                    multiline
                    numberOfLines={4}
                    textAlignVertical="top"
                  />
                </View>
                <View>
                  <Text style={[styles.label, { color: colors.mutedForeground }]}>CATEGORY</Text>
                  <View style={styles.catGrid}>
                    {CATEGORIES.map((c) => {
                      const cfg = CAT_CONFIG[c];
                      const active = form.category === c;
                      return (
                        <TouchableOpacity
                          key={c}
                          style={[styles.catOption, { backgroundColor: active ? cfg.bg : colors.muted, borderColor: active ? cfg.text : "transparent", borderWidth: 1.5 }]}
                          onPress={() => setForm({ ...form, category: c })}
                        >
                          <Feather name={cfg.icon} size={14} color={active ? cfg.text : colors.mutedForeground} />
                          <Text style={[styles.catOptionText, { color: active ? cfg.text : colors.mutedForeground }]}>{c}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
        </Modal>
      )}
    </View>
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
  addBtn: { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  filterScroll: { paddingHorizontal: 16, paddingVertical: 12, gap: 8 },
  filterChip: { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7, borderWidth: 1 },
  filterText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  card: { borderRadius: 16, padding: 14 },
  cardRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  dateBlock: { width: 52, borderRadius: 14, padding: 8, alignItems: "center", flexShrink: 0 },
  dateDay: { fontSize: 22, fontFamily: "Inter_700Bold", lineHeight: 26 },
  dateMonth: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  dateWeekday: { fontSize: 10, fontFamily: "Inter_400Regular" },
  cardInfo: { flex: 1, gap: 4 },
  catRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  catBadge: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 20, paddingHorizontal: 8, paddingVertical: 3 },
  catText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  untilText: { fontSize: 11, fontFamily: "Inter_400Regular" },
  eventTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", lineHeight: 20 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaText: { fontSize: 12, fontFamily: "Inter_400Regular", flex: 1 },
  expanded: { marginTop: 12, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, gap: 10 },
  description: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 20 },
  detailsGrid: { flexDirection: "row", gap: 20 },
  detailRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  detailText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  rsvpBar: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10,
  },
  rsvpLeft: { flexDirection: "row", alignItems: "center", gap: 7 },
  rsvpCount: { fontSize: 13, fontFamily: "Inter_500Medium" },
  rsvpBtn: { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7 },
  rsvpBtnText: { fontSize: 13, fontFamily: "Inter_700Bold" },
  reminderBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, borderRadius: 10, paddingVertical: 10 },
  reminderBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  deleteBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, borderRadius: 10, paddingVertical: 10 },
  deleteBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  empty: { alignItems: "center", paddingTop: 60, gap: 10 },
  emptyText: { fontSize: 15, fontFamily: "Inter_500Medium" },
  modal: { flex: 1 },
  modalHeader: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalTitle: { fontSize: 16, fontFamily: "Inter_700Bold" },
  modalCancel: { fontSize: 15, fontFamily: "Inter_400Regular" },
  modalSave: { fontSize: 15, fontFamily: "Inter_700Bold" },
  label: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8, marginBottom: 8 },
  input: { borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, fontFamily: "Inter_400Regular" },
  textArea: { minHeight: 100, paddingTop: 12 },
  catGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  catOption: { flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  catOptionText: { fontSize: 13, fontFamily: "Inter_500Medium" },
});
