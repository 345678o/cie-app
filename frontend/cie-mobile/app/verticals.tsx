import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HamburgerButton } from "@/components/HamburgerButton";
import { useUser } from "@/context/UserContext";
import { useColors } from "@/hooks/useColors";

interface Vertical {
  id: string;
  name: string;
  description: string;
  icon: React.ComponentProps<typeof Feather>["name"];
  iconBg: string;
  iconColor: string;
  department: string;
  lead: string;
  memberCount: number;
  activeTasks: number;
}

const VERTICALS: Vertical[] = [
  {
    id: "1",
    name: "Product Development",
    description: "Builds and ships digital products — apps, tools, and platforms that serve the CIE community.",
    icon: "cpu",
    iconBg: "#EDE9FE",
    iconColor: "#7C3AED",
    department: "Technical",
    lead: "Sneha Patel",
    memberCount: 8,
    activeTasks: 5,
  },
  {
    id: "2",
    name: "Microprojects",
    description: "Short-burst innovation sprints where small teams solve real problems in under 4 weeks.",
    icon: "zap",
    iconBg: "#FEF3C7",
    iconColor: "#B45309",
    department: "Technical",
    lead: "Casey Wong",
    memberCount: 6,
    activeTasks: 3,
  },
  {
    id: "3",
    name: "CIE Studio",
    description: "The creative arm of CIE — producing visual content, videos, photography, and brand assets.",
    icon: "aperture",
    iconBg: "#FCE7F3",
    iconColor: "#DB2777",
    department: "Graphic Design",
    lead: "Jordan Lee",
    memberCount: 9,
    activeTasks: 7,
  },
  {
    id: "4",
    name: "Cohort",
    description: "Manages the onboarding, mentorship, and growth programs for new CIE members each semester.",
    icon: "users",
    iconBg: "#DCFCE7",
    iconColor: "#15803D",
    department: "Content",
    lead: "Kabir Singh",
    memberCount: 5,
    activeTasks: 2,
  },
  {
    id: "5",
    name: "Core & Events",
    description: "Plans and executes CIE's flagship events, workshops, hackathons, and community gatherings.",
    icon: "calendar",
    iconBg: "#DBEAFE",
    iconColor: "#1D4ED8",
    department: "Operations & Finance",
    lead: "Arjun Kapoor",
    memberCount: 10,
    activeTasks: 4,
  },
  {
    id: "6",
    name: "Inventory",
    description: "Tracks CIE assets, equipment, and resources — procurement, allocation, and returns.",
    icon: "package",
    iconBg: "#F0FDF4",
    iconColor: "#166534",
    department: "Operations & Finance",
    lead: "Priya Nair",
    memberCount: 4,
    activeTasks: 1,
  },
];

function MiniBar({ value, max, color, bg }: { value: number; max: number; color: string; bg: string }) {
  const pct = max === 0 ? 0 : Math.min((value / max) * 100, 100);
  return (
    <View style={[miniBar.track, { backgroundColor: bg }]}>
      <View style={[miniBar.fill, { width: `${pct}%` as any, backgroundColor: color }]} />
    </View>
  );
}

const miniBar = StyleSheet.create({
  track: { height: 4, borderRadius: 2, flex: 1, overflow: "hidden" },
  fill: { height: 4, borderRadius: 2 },
});

export default function VerticalsScreen() {
  const colors = useColors();
  const { isAdmin } = useUser();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const [expanded, setExpanded] = useState<string | null>(null);

  const maxTasks = Math.max(...VERTICALS.map((v) => v.activeTasks), 1);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <View style={styles.titleRow}>
          <HamburgerButton />
          <Text style={[styles.title, { color: colors.foreground }]}>Verticals</Text>
        </View>
        <View style={[styles.countChip, { backgroundColor: colors.secondary }]}>
          <Text style={[styles.countText, { color: colors.primary }]}>{VERTICALS.length}</Text>
        </View>
      </View>

      <FlatList
        data={VERTICALS}
        keyExtractor={(v) => v.id}
        contentContainerStyle={{ padding: 16, paddingBottom: bottomPad + 32, gap: 12 }}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const isOpen = expanded === item.id;
          return (
            <TouchableOpacity
              style={[styles.card, { backgroundColor: colors.card, borderColor: isOpen ? colors.primary : colors.border, borderWidth: isOpen ? 1.5 : 1 }]}
              onPress={() => { Haptics.selectionAsync(); setExpanded(isOpen ? null : item.id); }}
              activeOpacity={0.85}
            >
              <View style={styles.cardRow}>
                <View style={[styles.iconWrap, { backgroundColor: item.iconBg }]}>
                  <Feather name={item.icon} size={20} color={item.iconColor} />
                </View>
                <View style={styles.cardInfo}>
                  <Text style={[styles.vName, { color: colors.foreground }]}>{item.name}</Text>
                  <View style={styles.metaRow}>
                    <View style={[styles.deptPill, { backgroundColor: colors.secondary }]}>
                      <Text style={[styles.deptPillText, { color: colors.primary }]}>{item.department}</Text>
                    </View>
                  </View>
                </View>
                <Feather name={isOpen ? "chevron-up" : "chevron-right"} size={16} color={colors.mutedForeground} />
              </View>

              {/* Task activity bar */}
              <View style={styles.barRow}>
                <Feather name="check-circle" size={12} color={colors.mutedForeground} />
                <Text style={[styles.barLabel, { color: colors.mutedForeground }]}>{item.activeTasks} active tasks</Text>
                <MiniBar value={item.activeTasks} max={maxTasks} color={item.iconColor} bg={item.iconBg} />
              </View>

              {isOpen && (
                <View style={[styles.expanded, { borderTopColor: colors.border }]}>
                  <Text style={[styles.description, { color: colors.mutedForeground }]}>{item.description}</Text>
                  <View style={styles.detailGrid}>
                    <View style={[styles.detailCell, { backgroundColor: colors.muted }]}>
                      <Feather name="user" size={13} color={colors.mutedForeground} />
                      <Text style={[styles.detailVal, { color: colors.foreground }]}>{item.lead}</Text>
                      <Text style={[styles.detailKey, { color: colors.mutedForeground }]}>Lead</Text>
                    </View>
                    <View style={[styles.detailCell, { backgroundColor: colors.muted }]}>
                      <Feather name="users" size={13} color={colors.mutedForeground} />
                      <Text style={[styles.detailVal, { color: colors.foreground }]}>{item.memberCount}</Text>
                      <Text style={[styles.detailKey, { color: colors.mutedForeground }]}>Members</Text>
                    </View>
                    <View style={[styles.detailCell, { backgroundColor: colors.muted }]}>
                      <Feather name="clipboard" size={13} color={colors.mutedForeground} />
                      <Text style={[styles.detailVal, { color: colors.foreground }]}>{item.activeTasks}</Text>
                      <Text style={[styles.detailKey, { color: colors.mutedForeground }]}>Tasks</Text>
                    </View>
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
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingBottom: 14, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  title: { fontSize: 22, fontFamily: "Inter_700Bold" },
  countChip: { borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5 },
  countText: { fontSize: 13, fontFamily: "Inter_700Bold" },
  card: { borderRadius: 16, padding: 16, gap: 10 },
  cardRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  iconWrap: { width: 46, height: 46, borderRadius: 14, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  cardInfo: { flex: 1, gap: 5 },
  vName: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  metaRow: { flexDirection: "row", gap: 6 },
  deptPill: { borderRadius: 20, paddingHorizontal: 8, paddingVertical: 3 },
  deptPillText: { fontSize: 11, fontFamily: "Inter_500Medium" },
  barRow: { flexDirection: "row", alignItems: "center", gap: 7 },
  barLabel: { fontSize: 11, fontFamily: "Inter_400Regular", width: 88 },
  expanded: { marginTop: 4, paddingTop: 14, borderTopWidth: StyleSheet.hairlineWidth, gap: 12 },
  description: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 20 },
  detailGrid: { flexDirection: "row", gap: 8 },
  detailCell: { flex: 1, borderRadius: 12, padding: 10, alignItems: "center", gap: 4 },
  detailVal: { fontSize: 15, fontFamily: "Inter_700Bold" },
  detailKey: { fontSize: 10, fontFamily: "Inter_400Regular" },
});
