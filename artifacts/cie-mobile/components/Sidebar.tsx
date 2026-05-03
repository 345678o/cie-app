import AsyncStorage from "@react-native-async-storage/async-storage";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, usePathname } from "expo-router";
import React from "react";
import {
  Alert,
  Animated,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSidebar } from "@/context/SidebarContext";
import { useTaskContext } from "@/context/TaskContext";
import { useUser } from "@/context/UserContext";
import { useColors } from "@/hooks/useColors";

const ROLE_CONFIG = {
  admin:  { label: "Admin",  bg: "#EDE9FE", text: "#7C3AED" },
  lead:   { label: "Lead",   bg: "#DBEAFE", text: "#1D4ED8" },
  member: { label: "Member", bg: "#F3F4F6", text: "#4B5563" },
} as const;

const ONBOARDED_KEY = "@cie_onboarded";

type NavSection = "main" | "team" | "manage" | "insights" | "app";
type UserRole = "admin" | "lead" | "member";

interface NavItem {
  label: string;
  icon: React.ComponentProps<typeof Feather>["name"];
  href: string;
  match: string;
  section: NavSection;
  roles: UserRole[];
}

const SECTION_LABELS: Record<NavSection, string> = {
  main:     "",
  team:     "TEAM",
  manage:   "MANAGE",
  insights: "INSIGHTS",
  app:      "APP",
};

const NAV_ITEMS: NavItem[] = [
  { label: "Home",          icon: "home",         href: "/(tabs)",           match: "/",              section: "main",     roles: ["admin","lead","member"] },
  { label: "Tasks",         icon: "check-square", href: "/(tabs)/tasks",     match: "/tasks",         section: "main",     roles: ["admin","lead","member"] },
  { label: "Stats",         icon: "bar-chart-2",  href: "/(tabs)/stats",     match: "/stats",         section: "main",     roles: ["admin","lead","member"] },
  { label: "Notifications",  icon: "bell",         href: "/notifications",    match: "/notifications", section: "team",     roles: ["admin","lead","member"] },
  { label: "Announcements", icon: "message-square",href: "/announcements",   match: "/announcements", section: "team",     roles: ["admin","lead","member"] },
  { label: "Discussions",   icon: "message-circle",href: "/discussions",     match: "/discussions",   section: "team",     roles: ["admin","lead","member"] },
  { label: "Events",        icon: "star",         href: "/events",           match: "/events",        section: "team",     roles: ["admin","lead","member"] },
  { label: "Calendar",      icon: "calendar",     href: "/calendar",         match: "/calendar",      section: "team",     roles: ["admin","lead","member"] },
  { label: "Attendance",    icon: "user-check",   href: "/attendance",       match: "/attendance",    section: "team",     roles: ["admin","lead","member"] },
  { label: "Teams",         icon: "flag",         href: "/teams",            match: "/teams",         section: "team",     roles: ["admin","lead","member"] },
  { label: "Members",       icon: "users",        href: "/members",          match: "/members",       section: "team",     roles: ["admin","lead"] },
  { label: "Departments",   icon: "grid",         href: "/departments",      match: "/departments",   section: "team",     roles: ["admin"] },
  { label: "Verticals",     icon: "layers",       href: "/verticals",        match: "/verticals",     section: "team",     roles: ["admin"] },
  { label: "Resources",     icon: "hard-drive",   href: "/resources",        match: "/resources",     section: "manage",   roles: ["admin","lead","member"] },
  { label: "Feedback",      icon: "message-circle",href: "/feedback",        match: "/feedback",      section: "manage",   roles: ["admin","lead","member"] },
  { label: "Reports",       icon: "file-text",    href: "/reports",          match: "/reports",       section: "manage",   roles: ["admin","lead"] },
  { label: "Finance",       icon: "dollar-sign",  href: "/finance",          match: "/finance",       section: "manage",   roles: ["admin"] },
  { label: "Analytics",     icon: "pie-chart",    href: "/analytics",        match: "/analytics",     section: "insights", roles: ["admin"] },
  { label: "Profile",       icon: "user",         href: "/(tabs)/profile",   match: "/profile",       section: "app",      roles: ["admin","lead","member"] },
  { label: "Settings",      icon: "settings",     href: "/settings",         match: "/settings",      section: "app",      roles: ["admin"] },
];

export function Sidebar() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const { isOpen, closeSidebar, slideAnim, backdropAnim, SIDEBAR_WIDTH } = useSidebar();
  const { tasks } = useTaskContext();
  const { user } = useUser();
  const pathname = usePathname();
  const roleConfig = ROLE_CONFIG[user.role];

  if (!isOpen) return null;

  function navigate(href: NavItem["href"]) {
    Haptics.selectionAsync();
    closeSidebar();
    setTimeout(() => router.push(href as any), 10);
  }

  async function doLogout() {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    await AsyncStorage.removeItem(ONBOARDED_KEY);
    router.replace("/login");
  }

  function handleLogout() {
    closeSidebar();
    if (Platform.OS === "web") {
      setTimeout(() => {
        if (window.confirm("Are you sure you want to log out?")) {
          doLogout();
        }
      }, 200);
      return;
    }
    setTimeout(() => {
      Alert.alert("Log Out", "Are you sure you want to log out?", [
        { text: "Cancel", style: "cancel" },
        { text: "Log Out", style: "destructive", onPress: doLogout },
      ]);
    }, 250);
  }

  const completedCount = tasks.filter((t) => t.status === "completed" || t.status === "approved").length;
  const totalCount = tasks.length;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <TouchableWithoutFeedback onPress={closeSidebar}>
        <Animated.View style={[styles.backdrop, { opacity: backdropAnim }]} />
      </TouchableWithoutFeedback>
      <Animated.View style={[styles.sidebar, { width: SIDEBAR_WIDTH, transform: [{ translateX: slideAnim }] }]}>
        <ScrollView contentContainerStyle={{ paddingTop: topPad + 16, paddingBottom: bottomPad + 24 }} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <View>
              <Text style={[styles.name, { color: colors.foreground }]}>{user.name}</Text>
              <Text style={[styles.meta, { color: colors.mutedForeground }]}>{user.department}</Text>
            </View>
            <View style={[styles.rolePill, { backgroundColor: roleConfig.bg }]}>
              <Text style={[styles.rolePillText, { color: roleConfig.text }]}>{roleConfig.label}</Text>
            </View>
          </View>

          <View style={[styles.summary, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.summaryTitle, { color: colors.foreground }]}>Task overview</Text>
            <View style={styles.summaryRow}>
              <View>
                <Text style={[styles.summaryNum, { color: colors.primary }]}>{totalCount}</Text>
                <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>Total tasks</Text>
              </View>
              <View>
                <Text style={[styles.summaryNum, { color: colors.low }]}>{completedCount}</Text>
                <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>Completed</Text>
              </View>
            </View>
          </View>

          {Object.entries(SECTION_LABELS).map(([section, title]) => {
            const items = NAV_ITEMS.filter((item) => item.section === section && item.roles.includes(user.role));
            if (!items.length) return null;
            return (
              <View key={section} style={styles.section}>
                {title ? <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>{title}</Text> : null}
                {items.map((item) => {
                  const active = pathname === item.match || pathname.startsWith(item.match + "/");
                  return (
                    <TouchableOpacity
                      key={item.label}
                      style={[styles.navItem, active && { backgroundColor: colors.secondary }]}
                      onPress={() => navigate(item.href)}
                    >
                      <View style={[styles.iconWrap, { backgroundColor: active ? colors.primary : colors.muted }]}>
                        <Feather name={item.icon} size={15} color={active ? "#FFF" : colors.mutedForeground} />
                      </View>
                      <Text style={[styles.navLabel, { color: active ? colors.primary : colors.foreground }]}>{item.label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            );
          })}

          <TouchableOpacity style={[styles.logoutBtn, { borderColor: colors.border }]} onPress={handleLogout}>
            <Feather name="log-out" size={15} color="#DC2626" />
            <Text style={styles.logoutText}>Log out</Text>
          </TouchableOpacity>
        </ScrollView>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.22)" },
  sidebar: { position: "absolute", left: 0, top: 0, bottom: 0, backgroundColor: "#FFF", elevation: 20, shadowColor: "#000", shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 2, height: 0 } },
  header: { paddingHorizontal: 18, marginBottom: 16, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  name: { fontSize: 18, fontFamily: "Inter_700Bold" },
  meta: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  rolePill: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  rolePillText: { fontSize: 11, fontFamily: "Inter_700Bold" },
  summary: { marginHorizontal: 18, borderRadius: 16, borderWidth: 1, padding: 14, marginBottom: 14 },
  summaryTitle: { fontSize: 13, fontFamily: "Inter_700Bold", marginBottom: 10 },
  summaryRow: { flexDirection: "row", justifyContent: "space-between" },
  summaryNum: { fontSize: 24, fontFamily: "Inter_700Bold" },
  summaryLabel: { fontSize: 11, fontFamily: "Inter_500Medium" },
  section: { marginBottom: 8 },
  sectionLabel: { fontSize: 10, fontFamily: "Inter_700Bold", letterSpacing: 0.8, paddingHorizontal: 18, marginBottom: 6, marginTop: 8 },
  navItem: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 18, paddingVertical: 12, marginHorizontal: 10, borderRadius: 14 },
  iconWrap: { width: 30, height: 30, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  navLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  logoutBtn: { marginHorizontal: 18, marginTop: 10, borderWidth: 1, borderRadius: 14, paddingVertical: 12, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 8 },
  logoutText: { color: "#DC2626", fontSize: 14, fontFamily: "Inter_700Bold" },
});