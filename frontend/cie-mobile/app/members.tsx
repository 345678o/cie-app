import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HamburgerButton } from "@/components/HamburgerButton";
import { useUser } from "@/context/UserContext";
import type { Role } from "@/context/UserContext";
import { useColors } from "@/hooks/useColors";

interface Member {
  id: string;
  name: string;
  initials: string;
  color: string;
  role: Role;
  department: string;
  vertical: string;
  email: string;
}

const INITIAL_MEMBERS: Member[] = [
  { id: "1", name: "Arjun Kapoor",  initials: "AK", color: "#7C3AED", role: "admin",  department: "Operations & Finance", vertical: "Core & Events",     email: "arjun@cie.in" },
  { id: "2", name: "Sneha Patel",   initials: "SP", color: "#1D4ED8", role: "lead",   department: "Technical",            vertical: "Product Development", email: "sneha@cie.in" },
  { id: "3", name: "Jordan Lee",    initials: "JL", color: "#22C55E", role: "lead",   department: "Graphic Design",       vertical: "CIE Studio",          email: "jordan@cie.in" },
  { id: "4", name: "Casey Wong",    initials: "CW", color: "#EF4444", role: "member", department: "Content",              vertical: "Microprojects",       email: "casey@cie.in" },
  { id: "5", name: "Maya Sharma",   initials: "MS", color: "#06B6D4", role: "member", department: "Photography",          vertical: "Cohort",              email: "maya@cie.in" },
  { id: "6", name: "Rohan Gupta",   initials: "RG", color: "#8B5CF6", role: "member", department: "Creatives",            vertical: "CIE Studio",          email: "rohan@cie.in" },
  { id: "7", name: "Priya Nair",    initials: "PN", color: "#EC4899", role: "lead",   department: "Promotions & Sponsorship", vertical: "Core & Events", email: "priya@cie.in" },
  { id: "8", name: "Dev Mehta",     initials: "DM", color: "#F97316", role: "member", department: "Technical",            vertical: "Product Development", email: "dev@cie.in" },
  { id: "9", name: "Isha Reddy",    initials: "IR", color: "#14B8A6", role: "member", department: "Content",              vertical: "Microprojects",       email: "isha@cie.in" },
  { id: "10", name: "Kabir Singh",  initials: "KS", color: "#6366F1", role: "member", department: "Graphic Design",       vertical: "Cohort",              email: "kabir@cie.in" },
];

const ROLE_CONFIG: Record<Role, { label: string; bg: string; text: string; icon: React.ComponentProps<typeof Feather>["name"] }> = {
  admin:  { label: "Admin",  bg: "#EDE9FE", text: "#7C3AED", icon: "shield" },
  lead:   { label: "Lead",   bg: "#DBEAFE", text: "#1D4ED8", icon: "star" },
  member: { label: "Member", bg: "#F3F4F6", text: "#4B5563", icon: "user" },
};

const ROLE_FILTERS = ["All", "Admin", "Lead", "Member"] as const;

export default function MembersScreen() {
  const colors = useColors();
  const { isAdmin } = useUser();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const [members, setMembers] = useState<Member[]>(INITIAL_MEMBERS);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<typeof ROLE_FILTERS[number]>("All");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [editTarget, setEditTarget] = useState<Member | null>(null);
  const [editRole, setEditRole] = useState<Role>("member");

  const filtered = useMemo(() => {
    return members.filter((m) => {
      const matchSearch = !search ||
        m.name.toLowerCase().includes(search.toLowerCase()) ||
        m.department.toLowerCase().includes(search.toLowerCase());
      const matchRole = roleFilter === "All" || m.role === roleFilter.toLowerCase();
      return matchSearch && matchRole;
    });
  }, [members, search, roleFilter]);

  function openEdit(m: Member) {
    setEditTarget(m);
    setEditRole(m.role);
  }

  function applyRoleChange() {
    if (!editTarget) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const rc = ROLE_CONFIG[editRole];
    setMembers((prev) =>
      prev.map((m) => m.id === editTarget.id ? { ...m, role: editRole, color: rc.text } : m)
    );
    setEditTarget(null);
  }

  function confirmRemove(id: string, name: string) {
    const remove = () => setMembers((prev) => prev.filter((m) => m.id !== id));
    if (Platform.OS === "web") {
      if (window.confirm(`Remove ${name} from CIE?`)) remove();
      return;
    }
    Alert.alert("Remove Member", `Remove ${name} from CIE?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: remove },
    ]);
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <View style={styles.titleRow}>
          <HamburgerButton />
          <Text style={[styles.title, { color: colors.foreground }]}>Members</Text>
        </View>
        <View style={[styles.countChip, { backgroundColor: colors.secondary }]}>
          <Text style={[styles.countText, { color: colors.primary }]}>{members.length}</Text>
        </View>
      </View>

      {/* Admin badge */}
      {isAdmin && (
        <View style={[styles.adminBanner, { backgroundColor: "#EDE9FE" }]}>
          <Feather name="shield" size={13} color="#7C3AED" />
          <Text style={[styles.adminBannerText, { color: "#7C3AED" }]}>Admin — tap any member to edit their role or remove them</Text>
        </View>
      )}

      {/* Search */}
      <View style={styles.searchWrap}>
        <View style={[styles.searchBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Feather name="search" size={16} color={colors.mutedForeground} />
          <TextInput
            style={[styles.searchInput, { color: colors.foreground }]}
            placeholder="Search members..."
            placeholderTextColor={colors.mutedForeground}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Feather name="x" size={15} color={colors.mutedForeground} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Role filters */}
      <View style={styles.filterRow}>
        {ROLE_FILTERS.map((r) => {
          const active = roleFilter === r;
          return (
            <TouchableOpacity
              key={r}
              style={[styles.filterChip, { backgroundColor: active ? colors.primary : colors.card, borderColor: active ? colors.primary : colors.border }]}
              onPress={() => { Haptics.selectionAsync(); setRoleFilter(r); }}
            >
              <Text style={[styles.filterText, { color: active ? "#FFF" : colors.mutedForeground }]}>{r}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(m) => m.id}
        contentContainerStyle={{ padding: 16, paddingBottom: bottomPad + 32, gap: 10 }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="users" size={36} color={colors.mutedForeground} style={{ opacity: 0.4 }} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>No members found</Text>
          </View>
        }
        renderItem={({ item }) => {
          const rc = ROLE_CONFIG[item.role];
          const isExpanded = expanded === item.id;
          return (
            <TouchableOpacity
              style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={() => { Haptics.selectionAsync(); setExpanded(isExpanded ? null : item.id); }}
              activeOpacity={0.85}
            >
              <View style={styles.cardMain}>
                <View style={[styles.avatar, { backgroundColor: item.color }]}>
                  <Text style={styles.avatarText}>{item.initials}</Text>
                </View>
                <View style={styles.info}>
                  <View style={styles.nameRow}>
                    <Text style={[styles.name, { color: colors.foreground }]}>{item.name}</Text>
                    <View style={[styles.roleBadge, { backgroundColor: rc.bg }]}>
                      <Feather name={rc.icon} size={10} color={rc.text} />
                      <Text style={[styles.roleText, { color: rc.text }]}>{rc.label}</Text>
                    </View>
                  </View>
                  <Text style={[styles.dept, { color: colors.mutedForeground }]}>{item.department}</Text>
                  <Text style={[styles.vertical, { color: colors.primary }]}>{item.vertical}</Text>
                </View>
                <Feather
                  name={isExpanded ? "chevron-up" : "chevron-down"}
                  size={16}
                  color={colors.mutedForeground}
                />
              </View>

              {isExpanded && (
                <View style={[styles.expanded, { borderTopColor: colors.border }]}>
                  <View style={styles.expandedRow}>
                    <Feather name="mail" size={13} color={colors.mutedForeground} />
                    <Text style={[styles.expandedText, { color: colors.mutedForeground }]}>{item.email}</Text>
                  </View>
                  <View style={styles.expandedRow}>
                    <Feather name="layers" size={13} color={colors.mutedForeground} />
                    <Text style={[styles.expandedText, { color: colors.mutedForeground }]}>{item.vertical}</Text>
                  </View>

                  {/* Admin-only actions */}
                  {isAdmin && (
                    <View style={styles.adminActions}>
                      <TouchableOpacity
                        style={[styles.actionBtn, { backgroundColor: "#EDE9FE" }]}
                        onPress={() => openEdit(item)}
                      >
                        <Feather name="edit-2" size={13} color="#7C3AED" />
                        <Text style={[styles.actionText, { color: "#7C3AED" }]}>Change Role</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.actionBtn, { backgroundColor: "#FEE2E2" }]}
                        onPress={() => confirmRemove(item.id, item.name)}
                      >
                        <Feather name="user-x" size={13} color="#DC2626" />
                        <Text style={[styles.actionText, { color: "#DC2626" }]}>Remove</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              )}
            </TouchableOpacity>
          );
        }}
      />

      {/* Admin: Edit Role Modal */}
      {isAdmin && (
        <Modal
          visible={!!editTarget}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => setEditTarget(null)}
        >
          <View style={[styles.modal, { backgroundColor: colors.background }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <TouchableOpacity onPress={() => setEditTarget(null)}>
                <Text style={[styles.modalCancel, { color: colors.mutedForeground }]}>Cancel</Text>
              </TouchableOpacity>
              <Text style={[styles.modalTitle, { color: colors.foreground }]}>Change Role</Text>
              <TouchableOpacity onPress={applyRoleChange}>
                <Text style={[styles.modalSave, { color: colors.primary }]}>Save</Text>
              </TouchableOpacity>
            </View>

            {editTarget && (
              <View style={{ padding: 24, gap: 16 }}>
                <View style={styles.editMemberRow}>
                  <View style={[styles.avatar, { backgroundColor: editTarget.color }]}>
                    <Text style={styles.avatarText}>{editTarget.initials}</Text>
                  </View>
                  <View>
                    <Text style={[styles.name, { color: colors.foreground }]}>{editTarget.name}</Text>
                    <Text style={[styles.dept, { color: colors.mutedForeground }]}>{editTarget.department}</Text>
                  </View>
                </View>

                <Text style={[styles.rolePickerLabel, { color: colors.mutedForeground }]}>SELECT ROLE</Text>
                {(["admin", "lead", "member"] as Role[]).map((r) => {
                  const c = ROLE_CONFIG[r];
                  const active = editRole === r;
                  return (
                    <TouchableOpacity
                      key={r}
                      style={[
                        styles.roleOption,
                        {
                          backgroundColor: active ? c.bg : colors.card,
                          borderColor: active ? c.text : colors.border,
                          borderWidth: active ? 2 : 1,
                        },
                      ]}
                      onPress={() => { Haptics.selectionAsync(); setEditRole(r); }}
                    >
                      <View style={[styles.roleOptionIcon, { backgroundColor: active ? c.text : colors.muted }]}>
                        <Feather name={c.icon} size={16} color={active ? "#FFF" : colors.mutedForeground} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.roleOptionLabel, { color: active ? c.text : colors.foreground }]}>{c.label}</Text>
                        <Text style={[styles.roleOptionDesc, { color: active ? c.text : colors.mutedForeground }]}>
                          {r === "admin" ? "Full system access, manage members & announcements" :
                           r === "lead" ? "Manage team tasks, post announcements" :
                           "View tasks & announcements, collaborate"}
                        </Text>
                      </View>
                      {active && <Feather name="check" size={16} color={c.text} />}
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}
          </View>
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
  countChip: { borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5 },
  countText: { fontSize: 13, fontFamily: "Inter_700Bold" },
  adminBanner: {
    flexDirection: "row", alignItems: "center", gap: 8,
    marginHorizontal: 16, marginTop: 10, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9,
  },
  adminBannerText: { fontSize: 12, fontFamily: "Inter_500Medium", flex: 1 },
  searchWrap: { paddingHorizontal: 16, paddingVertical: 12 },
  searchBox: {
    flexDirection: "row", alignItems: "center", borderRadius: 12, borderWidth: 1,
    paddingHorizontal: 12, paddingVertical: 10, gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  filterRow: { flexDirection: "row", paddingHorizontal: 16, gap: 8, marginBottom: 4 },
  filterChip: { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7, borderWidth: 1 },
  filterText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  card: { borderRadius: 16, padding: 14, borderWidth: 1 },
  cardMain: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  avatarText: { color: "#FFF", fontSize: 16, fontFamily: "Inter_700Bold" },
  info: { flex: 1, gap: 2 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  name: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  roleBadge: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 20, paddingHorizontal: 8, paddingVertical: 3 },
  roleText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  dept: { fontSize: 12, fontFamily: "Inter_400Regular" },
  vertical: { fontSize: 12, fontFamily: "Inter_500Medium" },
  expanded: { marginTop: 12, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, gap: 8 },
  expandedRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  expandedText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  adminActions: { flexDirection: "row", gap: 10, marginTop: 6 },
  actionBtn: { flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 },
  actionText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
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
  editMemberRow: { flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 8 },
  rolePickerLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8 },
  roleOption: { flexDirection: "row", alignItems: "center", gap: 14, borderRadius: 14, padding: 14 },
  roleOptionIcon: { width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  roleOptionLabel: { fontSize: 15, fontFamily: "Inter_700Bold" },
  roleOptionDesc: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
});
