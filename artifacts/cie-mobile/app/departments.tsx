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
import { useColors } from "@/hooks/useColors";

interface Department {
  id: string;
  name: string;
  description: string;
  icon: React.ComponentProps<typeof Feather>["name"];
  iconBg: string;
  iconColor: string;
  memberCount: number;
  lead: string;
  verticals: string[];
}

const DEPARTMENTS: Department[] = [
  {
    id: "1",
    name: "Technical",
    description: "Builds and maintains all digital products, platforms, and tools for CIE.",
    icon: "code",
    iconBg: "#EDE9FE",
    iconColor: "#7C3AED",
    memberCount: 12,
    lead: "Sneha Patel",
    verticals: ["Product Development", "Microprojects"],
  },
  {
    id: "2",
    name: "Graphic Design",
    description: "Creates visual identities, marketing assets, and all CIE brand materials.",
    icon: "pen-tool",
    iconBg: "#FCE7F3",
    iconColor: "#DB2777",
    memberCount: 8,
    lead: "Jordan Lee",
    verticals: ["CIE Studio"],
  },
  {
    id: "3",
    name: "Photography",
    description: "Captures events, products, and moments for CIE's media library.",
    icon: "camera",
    iconBg: "#FEF3C7",
    iconColor: "#B45309",
    memberCount: 5,
    lead: "Maya Sharma",
    verticals: ["CIE Studio", "Core & Events"],
  },
  {
    id: "4",
    name: "Content",
    description: "Produces written content, newsletters, social media, and editorial.",
    icon: "edit-3",
    iconBg: "#DCFCE7",
    iconColor: "#15803D",
    memberCount: 9,
    lead: "Casey Wong",
    verticals: ["Microprojects", "Cohort"],
  },
  {
    id: "5",
    name: "Creatives",
    description: "Conceptualises campaigns, events, and innovative CIE initiatives.",
    icon: "zap",
    iconBg: "#FFF7ED",
    iconColor: "#C2410C",
    memberCount: 7,
    lead: "Rohan Gupta",
    verticals: ["Core & Events"],
  },
  {
    id: "6",
    name: "Promotions & Sponsorship",
    description: "Drives outreach, partnerships, and sponsorship deals for CIE activities.",
    icon: "trending-up",
    iconBg: "#EFF6FF",
    iconColor: "#1D4ED8",
    memberCount: 6,
    lead: "Priya Nair",
    verticals: ["Core & Events", "Cohort"],
  },
  {
    id: "7",
    name: "Operations & Finance",
    description: "Manages logistics, budgets, procurement, and day-to-day CIE operations.",
    icon: "briefcase",
    iconBg: "#F0FDF4",
    iconColor: "#166534",
    memberCount: 5,
    lead: "Arjun Kapoor",
    verticals: ["Inventory", "Core & Events"],
  },
];

export default function DepartmentsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const [expanded, setExpanded] = useState<string | null>(null);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <View style={styles.titleRow}>
          <HamburgerButton />
          <Text style={[styles.title, { color: colors.foreground }]}>Departments</Text>
        </View>
        <View style={[styles.countChip, { backgroundColor: colors.secondary }]}>
          <Text style={[styles.countText, { color: colors.primary }]}>{DEPARTMENTS.length}</Text>
        </View>
      </View>

      <FlatList
        data={DEPARTMENTS}
        keyExtractor={(d) => d.id}
        contentContainerStyle={{ padding: 16, paddingBottom: bottomPad + 32, gap: 12 }}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const isOpen = expanded === item.id;
          return (
            <TouchableOpacity
              style={[styles.card, { backgroundColor: colors.card, borderColor: isOpen ? colors.primary : colors.border }]}
              onPress={() => { Haptics.selectionAsync(); setExpanded(isOpen ? null : item.id); }}
              activeOpacity={0.85}
            >
              <View style={styles.cardRow}>
                <View style={[styles.iconWrap, { backgroundColor: item.iconBg }]}>
                  <Feather name={item.icon} size={20} color={item.iconColor} />
                </View>
                <View style={styles.cardInfo}>
                  <Text style={[styles.deptName, { color: colors.foreground }]}>{item.name}</Text>
                  <View style={styles.metaRow}>
                    <Feather name="users" size={12} color={colors.mutedForeground} />
                    <Text style={[styles.metaText, { color: colors.mutedForeground }]}>{item.memberCount} members</Text>
                    <Text style={[styles.dot, { color: colors.mutedForeground }]}>·</Text>
                    <Text style={[styles.metaText, { color: colors.mutedForeground }]}>Lead: {item.lead}</Text>
                  </View>
                </View>
                <Feather name={isOpen ? "chevron-up" : "chevron-right"} size={16} color={colors.mutedForeground} />
              </View>

              {isOpen && (
                <View style={[styles.expandedSection, { borderTopColor: colors.border }]}>
                  <Text style={[styles.description, { color: colors.mutedForeground }]}>{item.description}</Text>
                  <View style={styles.verticalsWrap}>
                    <Text style={[styles.verticalsLabel, { color: colors.foreground }]}>Verticals</Text>
                    <View style={styles.verticalChips}>
                      {item.verticals.map((v) => (
                        <View key={v} style={[styles.verticalChip, { backgroundColor: colors.secondary }]}>
                          <Text style={[styles.verticalChipText, { color: colors.primary }]}>{v}</Text>
                        </View>
                      ))}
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
  card: { borderRadius: 16, padding: 16, borderWidth: 1.5 },
  cardRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  iconWrap: { width: 46, height: 46, borderRadius: 14, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  cardInfo: { flex: 1, gap: 4 },
  deptName: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 5, flexWrap: "wrap" },
  metaText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  dot: { fontSize: 12 },
  expandedSection: { marginTop: 14, paddingTop: 14, borderTopWidth: StyleSheet.hairlineWidth, gap: 14 },
  description: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 20 },
  verticalsWrap: { gap: 8 },
  verticalsLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  verticalChips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  verticalChip: { borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5 },
  verticalChipText: { fontSize: 12, fontFamily: "Inter_500Medium" },
});
