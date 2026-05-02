import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useMemo, useState } from "react";
import {
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HamburgerButton } from "@/components/HamburgerButton";
import { useColors } from "@/hooks/useColors";

interface Member {
  id: string;
  name: string;
  initials: string;
  color: string;
  role: "admin" | "lead" | "member";
  department: string;
  vertical: string;
  email: string;
}

const MEMBERS: Member[] = [
  { id: "1", name: "Arjun Kapoor",  initials: "AK", color: "#7C3AED", role: "admin",  department: "Operations & Finance", vertical: "Core & Events",     email: "arjun@cie.in" },
  { id: "2", name: "Sneha Patel",   initials: "SP", color: "#F59E0B", role: "lead",   department: "Technical",            vertical: "Product Development", email: "sneha@cie.in" },
  { id: "3", name: "Jordan Lee",    initials: "JL", color: "#22C55E", role: "lead",   department: "Graphic Design",       vertical: "CIE Studio",          email: "jordan@cie.in" },
  { id: "4", name: "Casey Wong",    initials: "CW", color: "#EF4444", role: "member", department: "Content",              vertical: "Microprojects",       email: "casey@cie.in" },
  { id: "5", name: "Maya Sharma",   initials: "MS", color: "#06B6D4", role: "member", department: "Photography",          vertical: "Cohort",              email: "maya@cie.in" },
  { id: "6", name: "Rohan Gupta",   initials: "RG", color: "#8B5CF6", role: "member", department: "Creatives",            vertical: "CIE Studio",          email: "rohan@cie.in" },
  { id: "7", name: "Priya Nair",    initials: "PN", color: "#EC4899", role: "lead",   department: "Promotions & Sponsorship", vertical: "Core & Events", email: "priya@cie.in" },
  { id: "8", name: "Dev Mehta",     initials: "DM", color: "#F97316", role: "member", department: "Technical",            vertical: "Product Development", email: "dev@cie.in" },
  { id: "9", name: "Isha Reddy",    initials: "IR", color: "#14B8A6", role: "member", department: "Content",              vertical: "Microprojects",       email: "isha@cie.in" },
  { id: "10", name: "Kabir Singh",  initials: "KS", color: "#6366F1", role: "member", department: "Graphic Design",      vertical: "Cohort",              email: "kabir@cie.in" },
];

const ROLE_CONFIG = {
  admin:  { label: "Admin",  bg: "#EDE9FE", text: "#7C3AED" },
  lead:   { label: "Lead",   bg: "#DBEAFE", text: "#1D4ED8" },
  member: { label: "Member", bg: "#F3F4F6", text: "#4B5563" },
};

const ROLE_FILTERS = ["All", "Admin", "Lead", "Member"] as const;

export default function MembersScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<typeof ROLE_FILTERS[number]>("All");
  const [selected, setSelected] = useState<Member | null>(null);

  const filtered = useMemo(() => {
    return MEMBERS.filter((m) => {
      const matchSearch = !search ||
        m.name.toLowerCase().includes(search.toLowerCase()) ||
        m.department.toLowerCase().includes(search.toLowerCase());
      const matchRole = roleFilter === "All" || m.role === roleFilter.toLowerCase();
      return matchSearch && matchRole;
    });
  }, [search, roleFilter]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <View style={styles.titleRow}>
          <HamburgerButton />
          <Text style={[styles.title, { color: colors.foreground }]}>Members</Text>
        </View>
        <View style={[styles.countChip, { backgroundColor: colors.secondary }]}>
          <Text style={[styles.countText, { color: colors.primary }]}>{MEMBERS.length}</Text>
        </View>
      </View>

      {/* Search */}
      <View style={[styles.searchWrap, { borderBottomColor: colors.border }]}>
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
          return (
            <TouchableOpacity
              style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={() => { Haptics.selectionAsync(); setSelected(selected?.id === item.id ? null : item); }}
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
                      <Text style={[styles.roleText, { color: rc.text }]}>{rc.label}</Text>
                    </View>
                  </View>
                  <Text style={[styles.dept, { color: colors.mutedForeground }]}>{item.department}</Text>
                  <Text style={[styles.vertical, { color: colors.primary }]}>{item.vertical}</Text>
                </View>
                <Feather
                  name={selected?.id === item.id ? "chevron-up" : "chevron-down"}
                  size={16}
                  color={colors.mutedForeground}
                />
              </View>

              {selected?.id === item.id && (
                <View style={[styles.expanded, { borderTopColor: colors.border }]}>
                  <View style={styles.expandedRow}>
                    <Feather name="mail" size={13} color={colors.mutedForeground} />
                    <Text style={[styles.expandedText, { color: colors.mutedForeground }]}>{item.email}</Text>
                  </View>
                  <View style={styles.expandedRow}>
                    <Feather name="layers" size={13} color={colors.mutedForeground} />
                    <Text style={[styles.expandedText, { color: colors.mutedForeground }]}>{item.vertical}</Text>
                  </View>
                </View>
              )}
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  title: { fontSize: 22, fontFamily: "Inter_700Bold" },
  countChip: { borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5 },
  countText: { fontSize: 13, fontFamily: "Inter_700Bold" },
  searchWrap: { paddingHorizontal: 16, paddingVertical: 12 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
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
  roleBadge: { borderRadius: 20, paddingHorizontal: 8, paddingVertical: 2 },
  roleText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  dept: { fontSize: 12, fontFamily: "Inter_400Regular" },
  vertical: { fontSize: 12, fontFamily: "Inter_500Medium" },
  expanded: { marginTop: 12, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, gap: 8 },
  expandedRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  expandedText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  empty: { alignItems: "center", paddingTop: 60, gap: 10 },
  emptyText: { fontSize: 15, fontFamily: "Inter_500Medium" },
});
