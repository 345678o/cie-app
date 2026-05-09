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
import { useUser } from "@/context/UserContext";
import { useColors } from "@/hooks/useColors";

interface TeamMember {
  id: string;
  name: string;
  initials: string;
  color: string;
  role: "lead" | "member";
}

interface EventTeam {
  id: string;
  name: string;
  description: string;
  eventName: string;
  eventColor: string;
  eventBg: string;
  members: TeamMember[];
  maxSize: number;
}

const ROSTER: TeamMember[] = [
  { id: "1", name: "Arjun Kapoor",  initials: "AK", color: "#7C3AED", role: "member" },
  { id: "2", name: "Sneha Patel",   initials: "SP", color: "#1D4ED8", role: "member" },
  { id: "3", name: "Jordan Lee",    initials: "JL", color: "#22C55E", role: "member" },
  { id: "4", name: "Casey Wong",    initials: "CW", color: "#E11D48", role: "member" },
  { id: "5", name: "Priya Nair",    initials: "PN", color: "#F59E0B", role: "member" },
  { id: "6", name: "Dev Mehta",     initials: "DM", color: "#8B5CF6", role: "member" },
  { id: "7", name: "Rohan Gupta",   initials: "RG", color: "#059669", role: "member" },
  { id: "8", name: "Isha Reddy",    initials: "IR", color: "#0284C7", role: "member" },
  { id: "9", name: "Kabir Singh",   initials: "KS", color: "#D97706", role: "member" },
];

const EVENT_OPTIONS = [
  { name: "Q2 Hackathon 2025",        color: "#1D4ED8", bg: "#DBEAFE" },
  { name: "UI/UX Design Workshop",    color: "#7C3AED", bg: "#EDE9FE" },
  { name: "Monthly All-Hands",        color: "#B45309", bg: "#FEF3C7" },
  { name: "End-of-Semester Celebration",color:"#15803D",bg: "#DCFCE7" },
  { name: "Inter-College Tech Fest",  color: "#DC2626", bg: "#FEE2E2" },
];

const SAMPLE_TEAMS: EventTeam[] = [
  {
    id: "t1",
    name: "Hackathon Alpha",
    description: "Core dev & design team for the Q2 hackathon. Responsible for building the main prototype.",
    eventName: "Q2 Hackathon 2025",
    eventColor: "#1D4ED8",
    eventBg: "#DBEAFE",
    members: [
      { id: "1", name: "Arjun Kapoor", initials: "AK", color: "#7C3AED", role: "lead" },
      { id: "3", name: "Jordan Lee",   initials: "JL", color: "#22C55E", role: "member" },
      { id: "6", name: "Dev Mehta",    initials: "DM", color: "#8B5CF6", role: "member" },
      { id: "4", name: "Casey Wong",   initials: "CW", color: "#E11D48", role: "member" },
    ],
    maxSize: 4,
  },
  {
    id: "t2",
    name: "Design Crew",
    description: "Workshop coordination and hands-on Figma facilitation for the UI/UX session.",
    eventName: "UI/UX Design Workshop",
    eventColor: "#7C3AED",
    eventBg: "#EDE9FE",
    members: [
      { id: "2", name: "Sneha Patel", initials: "SP", color: "#1D4ED8", role: "lead"   },
      { id: "9", name: "Kabir Singh", initials: "KS", color: "#D97706", role: "member" },
      { id: "8", name: "Isha Reddy",  initials: "IR", color: "#0284C7", role: "member" },
    ],
    maxSize: 5,
  },
  {
    id: "t3",
    name: "Social Squad",
    description: "Planning and executing the end-of-semester celebration — food, games, awards.",
    eventName: "End-of-Semester Celebration",
    eventColor: "#15803D",
    eventBg: "#DCFCE7",
    members: [
      { id: "5", name: "Priya Nair",   initials: "PN", color: "#F59E0B", role: "lead"   },
      { id: "4", name: "Casey Wong",   initials: "CW", color: "#E11D48", role: "member" },
      { id: "7", name: "Rohan Gupta",  initials: "RG", color: "#059669", role: "member" },
      { id: "8", name: "Isha Reddy",   initials: "IR", color: "#0284C7", role: "member" },
      { id: "6", name: "Dev Mehta",    initials: "DM", color: "#8B5CF6", role: "member" },
    ],
    maxSize: 8,
  },
  {
    id: "t4",
    name: "Tech Fest Delegation",
    description: "Selected members representing CIE at the inter-college tech fest.",
    eventName: "Inter-College Tech Fest",
    eventColor: "#DC2626",
    eventBg: "#FEE2E2",
    members: [
      { id: "1", name: "Arjun Kapoor",  initials: "AK", color: "#7C3AED", role: "lead"   },
      { id: "2", name: "Sneha Patel",   initials: "SP", color: "#1D4ED8", role: "member" },
      { id: "3", name: "Jordan Lee",    initials: "JL", color: "#22C55E", role: "member" },
    ],
    maxSize: 6,
  },
];

export default function TeamsScreen() {
  const colors  = useColors();
  const insets  = useSafeAreaInsets();
  const topPad  = Platform.OS === "web" ? 67 : insets.top;
  const botPad  = Platform.OS === "web" ? 34 : insets.bottom;
  const { user, isAdmin, isLead } = useUser();
  const canManage = isAdmin || isLead;

  const [teams, setTeams]       = useState<EventTeam[]>(SAMPLE_TEAMS);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    name: "",
    description: "",
    eventIdx: 0,
    memberIds: [] as string[],
    leadId: "",
    maxSize: "6",
  });

  function toggleMember(id: string) {
    Haptics.selectionAsync();
    setForm((f) => ({
      ...f,
      memberIds: f.memberIds.includes(id) ? f.memberIds.filter((m) => m !== id) : [...f.memberIds, id],
      leadId: f.leadId === "" && !f.memberIds.includes(id) ? id : f.leadId,
    }));
  }

  function handleCreate() {
    if (!form.name.trim() || form.memberIds.length === 0) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const ev = EVENT_OPTIONS[form.eventIdx];
    const members = form.memberIds.map((id) => {
      const r = ROSTER.find((m) => m.id === id)!;
      return { ...r, role: (id === form.leadId ? "lead" : "member") as "lead" | "member" };
    });
    const newTeam: EventTeam = {
      id: Date.now().toString(),
      name: form.name.trim(),
      description: form.description.trim(),
      eventName: ev.name,
      eventColor: ev.color,
      eventBg: ev.bg,
      members,
      maxSize: parseInt(form.maxSize) || 6,
    };
    setTeams([newTeam, ...teams]);
    setForm({ name: "", description: "", eventIdx: 0, memberIds: [], leadId: "", maxSize: "6" });
    setShowModal(false);
  }

  function confirmDelete(id: string, name: string) {
    const remove = () => setTeams((prev) => prev.filter((t) => t.id !== id));
    if (Platform.OS === "web") {
      if (window.confirm(`Delete team "${name}"?`)) remove();
      return;
    }
    Alert.alert("Delete Team", `Remove "${name}"?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: remove },
    ]);
  }

  function toggleExpand(id: string) {
    Haptics.selectionAsync();
    setExpanded((prev) => (prev === id ? null : id));
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <View style={styles.headerLeft}>
          <HamburgerButton />
          <View>
            <Text style={[styles.title, { color: colors.foreground }]}>Event Teams</Text>
            <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
              {teams.length} team{teams.length !== 1 ? "s" : ""} · {teams.reduce((s, t) => s + t.members.length, 0)} members
            </Text>
          </View>
        </View>
        {canManage && (
          <TouchableOpacity
            style={[styles.addBtn, { backgroundColor: colors.primary }]}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); setShowModal(true); }}
          >
            <Feather name="plus" size={18} color="#FFF" />
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={teams}
        keyExtractor={(t) => t.id}
        contentContainerStyle={{ padding: 20, paddingBottom: botPad + 32, gap: 14 }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="users" size={36} color={colors.mutedForeground} style={{ opacity: 0.4 }} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No teams yet</Text>
            {canManage && (
              <Text style={[styles.emptyDesc, { color: colors.mutedForeground }]}>
                Create your first event team with the + button above.
              </Text>
            )}
          </View>
        }
        renderItem={({ item }) => {
          const isOpen = expanded === item.id;
          const lead = item.members.find((m) => m.role === "lead");
          const fillPct = Math.round((item.members.length / item.maxSize) * 100);

          return (
            <TouchableOpacity
              style={[
                styles.teamCard,
                {
                  backgroundColor: colors.card,
                  borderColor: isOpen ? item.eventColor : colors.border,
                  borderWidth: isOpen ? 1.5 : 1,
                },
              ]}
              onPress={() => toggleExpand(item.id)}
              activeOpacity={0.87}
            >
              {/* Event badge + chevron */}
              <View style={styles.cardTop}>
                <View style={[styles.eventBadge, { backgroundColor: item.eventBg }]}>
                  <Feather name="calendar" size={10} color={item.eventColor} />
                  <Text style={[styles.eventBadgeText, { color: item.eventColor }]} numberOfLines={1}>
                    {item.eventName}
                  </Text>
                </View>
                {canManage && (
                  <TouchableOpacity
                    onPress={() => confirmDelete(item.id, item.name)}
                    hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
                  >
                    <Feather name="trash-2" size={14} color={colors.mutedForeground} />
                  </TouchableOpacity>
                )}
              </View>

              {/* Team name */}
              <Text style={[styles.teamName, { color: colors.foreground }]}>{item.name}</Text>

              {/* Members preview + capacity */}
              <View style={styles.membersRow}>
                {/* Avatar stack */}
                <View style={styles.avatarStack}>
                  {item.members.slice(0, 5).map((m, i) => (
                    <View
                      key={m.id}
                      style={[
                        styles.avatar,
                        {
                          backgroundColor: m.color,
                          marginLeft: i > 0 ? -8 : 0,
                          zIndex: 10 - i,
                          borderColor: colors.card,
                        },
                      ]}
                    >
                      <Text style={styles.avatarText}>{m.initials}</Text>
                    </View>
                  ))}
                  {item.members.length > 5 && (
                    <View style={[styles.avatar, styles.avatarMore, { backgroundColor: colors.muted, marginLeft: -8, borderColor: colors.card }]}>
                      <Text style={[styles.avatarMoreText, { color: colors.mutedForeground }]}>
                        +{item.members.length - 5}
                      </Text>
                    </View>
                  )}
                </View>

                {/* Capacity */}
                <View style={styles.capacityWrap}>
                  <View style={[styles.capacityBg, { backgroundColor: colors.muted }]}>
                    <View style={[styles.capacityFill, { width: `${fillPct}%` as any, backgroundColor: item.eventColor }]} />
                  </View>
                  <Text style={[styles.capacityText, { color: colors.mutedForeground }]}>
                    {item.members.length}/{item.maxSize}
                  </Text>
                </View>
              </View>

              {/* Expanded content */}
              {isOpen && (
                <View style={[styles.expandedSection, { borderTopColor: colors.border }]}>
                  {/* Description */}
                  {item.description ? (
                    <Text style={[styles.description, { color: colors.mutedForeground }]}>{item.description}</Text>
                  ) : null}

                  {/* Member list */}
                  <Text style={[styles.membersLabel, { color: colors.mutedForeground }]}>MEMBERS</Text>
                  {item.members.map((m) => (
                    <View key={m.id} style={[styles.memberRow, { borderBottomColor: colors.border }]}>
                      <View style={[styles.memberAvatar, { backgroundColor: m.color }]}>
                        <Text style={styles.memberAvatarText}>{m.initials}</Text>
                      </View>
                      <Text style={[styles.memberName, { color: colors.foreground }]}>{m.name}</Text>
                      {m.role === "lead" && (
                        <View style={[styles.leadBadge, { backgroundColor: item.eventBg }]}>
                          <Feather name="star" size={9} color={item.eventColor} />
                          <Text style={[styles.leadBadgeText, { color: item.eventColor }]}>Lead</Text>
                        </View>
                      )}
                    </View>
                  ))}

                  {/* Slots remaining */}
                  {item.members.length < item.maxSize && (
                    <View style={[styles.slotsRow, { backgroundColor: colors.muted }]}>
                      <Feather name="user-plus" size={13} color={colors.mutedForeground} />
                      <Text style={[styles.slotsText, { color: colors.mutedForeground }]}>
                        {item.maxSize - item.members.length} slot{item.maxSize - item.members.length !== 1 ? "s" : ""} open
                      </Text>
                    </View>
                  )}
                </View>
              )}

              {/* Chevron */}
              <View style={styles.chevronRow}>
                <Feather name={isOpen ? "chevron-up" : "chevron-down"} size={15} color={colors.mutedForeground} />
              </View>
            </TouchableOpacity>
          );
        }}
      />

      {/* Create Team Modal */}
      {canManage && (
        <Modal
          visible={showModal}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => setShowModal(false)}
        >
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
            <View style={[styles.modal, { backgroundColor: colors.background }]}>
              <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
                <TouchableOpacity onPress={() => setShowModal(false)}>
                  <Text style={[styles.modalCancel, { color: colors.mutedForeground }]}>Cancel</Text>
                </TouchableOpacity>
                <Text style={[styles.modalTitle, { color: colors.foreground }]}>New Team</Text>
                <TouchableOpacity
                  onPress={handleCreate}
                  disabled={!form.name.trim() || form.memberIds.length === 0}
                >
                  <Text style={[
                    styles.modalCreate,
                    { color: form.name.trim() && form.memberIds.length > 0 ? colors.primary : colors.mutedForeground },
                  ]}>
                    Create
                  </Text>
                </TouchableOpacity>
              </View>

              <ScrollView contentContainerStyle={{ padding: 20, gap: 20 }} showsVerticalScrollIndicator={false}>
                {/* Team name */}
                <View>
                  <Text style={[styles.label, { color: colors.mutedForeground }]}>TEAM NAME</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
                    placeholder="e.g. Alpha Squad"
                    placeholderTextColor={colors.mutedForeground}
                    value={form.name}
                    onChangeText={(v) => setForm({ ...form, name: v })}
                  />
                </View>

                {/* Description */}
                <View>
                  <Text style={[styles.label, { color: colors.mutedForeground }]}>DESCRIPTION (OPTIONAL)</Text>
                  <TextInput
                    style={[styles.input, styles.textArea, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
                    placeholder="What is this team doing?"
                    placeholderTextColor={colors.mutedForeground}
                    value={form.description}
                    onChangeText={(v) => setForm({ ...form, description: v })}
                    multiline
                    numberOfLines={3}
                    textAlignVertical="top"
                  />
                </View>

                {/* Max size */}
                <View>
                  <Text style={[styles.label, { color: colors.mutedForeground }]}>MAX TEAM SIZE</Text>
                  <View style={styles.sizeBtns}>
                    {["2", "4", "6", "8", "10"].map((s) => (
                      <TouchableOpacity
                        key={s}
                        style={[
                          styles.sizeBtn,
                          {
                            backgroundColor: form.maxSize === s ? colors.primary : colors.muted,
                            borderColor:     form.maxSize === s ? colors.primary : "transparent",
                          },
                        ]}
                        onPress={() => { Haptics.selectionAsync(); setForm({ ...form, maxSize: s }); }}
                      >
                        <Text style={[styles.sizeBtnText, { color: form.maxSize === s ? "#FFF" : colors.mutedForeground }]}>{s}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {/* Event */}
                <View>
                  <Text style={[styles.label, { color: colors.mutedForeground }]}>FOR EVENT</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                    {EVENT_OPTIONS.map((ev, i) => {
                      const active = form.eventIdx === i;
                      return (
                        <TouchableOpacity
                          key={i}
                          style={[
                            styles.eventChip,
                            {
                              backgroundColor: active ? ev.bg : colors.muted,
                              borderColor:     active ? ev.color : "transparent",
                              borderWidth:     active ? 1.5 : 0,
                            },
                          ]}
                          onPress={() => { Haptics.selectionAsync(); setForm({ ...form, eventIdx: i }); }}
                        >
                          <Text style={[styles.eventChipText, { color: active ? ev.color : colors.mutedForeground }]} numberOfLines={1}>
                            {ev.name}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </ScrollView>
                </View>

                {/* Member picker */}
                <View>
                  <Text style={[styles.label, { color: colors.mutedForeground }]}>
                    ADD MEMBERS ({form.memberIds.length}/{form.maxSize})
                  </Text>
                  <View style={styles.rosterGrid}>
                    {ROSTER.map((m) => {
                      const selected = form.memberIds.includes(m.id);
                      const isLead   = form.leadId === m.id;
                      return (
                        <TouchableOpacity
                          key={m.id}
                          style={[
                            styles.rosterChip,
                            {
                              backgroundColor: selected ? m.color + "22" : colors.muted,
                              borderColor:     selected ? m.color : "transparent",
                              borderWidth:     selected ? 1.5 : 0,
                            },
                          ]}
                          onPress={() => toggleMember(m.id)}
                          disabled={!selected && form.memberIds.length >= parseInt(form.maxSize)}
                        >
                          <View style={[styles.rosterAvatar, { backgroundColor: selected ? m.color : colors.border }]}>
                            <Text style={[styles.rosterInitials, { color: selected ? "#FFF" : colors.mutedForeground }]}>{m.initials}</Text>
                          </View>
                          <Text style={[styles.rosterName, { color: selected ? colors.foreground : colors.mutedForeground }]} numberOfLines={1}>
                            {m.name.split(" ")[0]}
                          </Text>
                          {isLead && selected && (
                            <Feather name="star" size={11} color={m.color} />
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                {/* Lead picker (only if members selected) */}
                {form.memberIds.length > 0 && (
                  <View>
                    <Text style={[styles.label, { color: colors.mutedForeground }]}>TEAM LEAD</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                      {form.memberIds.map((id) => {
                        const m = ROSTER.find((r) => r.id === id)!;
                        const isActive = form.leadId === id;
                        return (
                          <TouchableOpacity
                            key={id}
                            style={[
                              styles.leadChip,
                              {
                                backgroundColor: isActive ? m.color : colors.muted,
                                borderColor:     isActive ? m.color : "transparent",
                              },
                            ]}
                            onPress={() => { Haptics.selectionAsync(); setForm({ ...form, leadId: id }); }}
                          >
                            <Feather name="star" size={11} color={isActive ? "#FFF" : colors.mutedForeground} />
                            <Text style={[styles.leadChipText, { color: isActive ? "#FFF" : colors.mutedForeground }]}>
                              {m.name.split(" ")[0]}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                  </View>
                )}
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
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  title:      { fontSize: 22, fontFamily: "Inter_700Bold" },
  subtitle:   { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 1 },
  addBtn:     { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  empty:      { alignItems: "center", paddingTop: 80, gap: 10 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  emptyDesc:  { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },

  teamCard:    { borderRadius: 18, padding: 16, gap: 10 },
  cardTop:     { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  eventBadge:  { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4, maxWidth: "80%" },
  eventBadgeText:{ fontSize: 11, fontFamily: "Inter_600SemiBold" },
  teamName:    { fontSize: 18, fontFamily: "Inter_700Bold", lineHeight: 24 },

  membersRow:  { flexDirection: "row", alignItems: "center", gap: 12 },
  avatarStack: { flexDirection: "row", alignItems: "center" },
  avatar: {
    width: 28, height: 28, borderRadius: 14,
    alignItems: "center", justifyContent: "center", borderWidth: 2,
  },
  avatarText:    { color: "#FFF", fontSize: 9, fontFamily: "Inter_700Bold" },
  avatarMore:    {},
  avatarMoreText:{ fontSize: 9, fontFamily: "Inter_600SemiBold" },

  capacityWrap:  { flex: 1, gap: 4 },
  capacityBg:    { height: 4, borderRadius: 2, overflow: "hidden" },
  capacityFill:  { height: "100%", borderRadius: 2 },
  capacityText:  { fontSize: 10, fontFamily: "Inter_400Regular" },

  chevronRow:   { position: "absolute", top: 16, right: 16 },

  expandedSection:{ borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 12, gap: 10 },
  description:    { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 19 },
  membersLabel:   { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8 },
  memberRow: {
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  memberAvatar:     { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  memberAvatarText: { color: "#FFF", fontSize: 11, fontFamily: "Inter_700Bold" },
  memberName:       { flex: 1, fontSize: 14, fontFamily: "Inter_500Medium" },
  leadBadge: {
    flexDirection: "row", alignItems: "center", gap: 4,
    borderRadius: 20, paddingHorizontal: 8, paddingVertical: 3,
  },
  leadBadgeText: { fontSize: 10, fontFamily: "Inter_700Bold" },
  slotsRow: {
    flexDirection: "row", alignItems: "center", gap: 6,
    borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8,
  },
  slotsText: { fontSize: 12, fontFamily: "Inter_400Regular" },

  /* Modal */
  modal: { flex: 1 },
  modalHeader: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalTitle:  { fontSize: 16, fontFamily: "Inter_700Bold" },
  modalCancel: { fontSize: 15, fontFamily: "Inter_400Regular" },
  modalCreate: { fontSize: 15, fontFamily: "Inter_700Bold" },
  label:  { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8, marginBottom: 8 },
  input:  { borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, fontFamily: "Inter_400Regular" },
  textArea: { minHeight: 80, paddingTop: 12 },
  sizeBtns: { flexDirection: "row", gap: 8 },
  sizeBtn:  { flex: 1, borderRadius: 10, paddingVertical: 10, alignItems: "center", borderWidth: 1.5 },
  sizeBtnText: { fontSize: 14, fontFamily: "Inter_700Bold" },
  eventChip: { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, maxWidth: 200 },
  eventChipText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  rosterGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  rosterChip: {
    flexDirection: "row", alignItems: "center", gap: 6,
    borderRadius: 14, paddingVertical: 7, paddingHorizontal: 10,
  },
  rosterAvatar:   { width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  rosterInitials: { fontSize: 10, fontFamily: "Inter_700Bold" },
  rosterName:     { fontSize: 12, fontFamily: "Inter_500Medium", maxWidth: 65 },
  leadChip: {
    flexDirection: "row", alignItems: "center", gap: 5,
    borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7, borderWidth: 1.5,
  },
  leadChipText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
});
