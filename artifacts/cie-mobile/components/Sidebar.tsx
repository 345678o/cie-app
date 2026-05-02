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
    router.replace("/");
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
      {/* Backdrop */}
      <TouchableWithoutFeedback onPress={closeSidebar}>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            styles.backdrop,
            { opacity: backdropAnim },
          ]}
        />
      </TouchableWithoutFeedback>

      {/* Drawer panel */}
      <Animated.View
        style={[
          styles.drawer,
          {
            width: SIDEBAR_WIDTH,
            backgroundColor: colors.card,
            paddingTop: topPad + 8,
            paddingBottom: bottomPad + 16,
            transform: [{ translateX: slideAnim }],
          },
        ]}
      >
        {/* Header */}
        <View style={styles.drawerHeader}>
          <View style={[styles.logoChip, { backgroundColor: colors.primary }]}>
            <Text style={styles.logoText}>CIE</Text>
          </View>
          <Text style={[styles.logoLabel, { color: colors.mutedForeground }]}>Task Manager</Text>
          <TouchableOpacity style={styles.closeBtn} onPress={closeSidebar}>
            <Feather name="x" size={20} color={colors.mutedForeground} />
          </TouchableOpacity>
        </View>

        {/* User card */}
        <View style={[styles.userCard, { backgroundColor: colors.secondary, borderColor: colors.accent }]}>
          <View style={[styles.userAvatar, { backgroundColor: user.color }]}>
            <Text style={styles.userInitials}>{user.initials}</Text>
          </View>
          <View style={styles.userInfo}>
            <Text style={[styles.userName, { color: colors.foreground }]} numberOfLines={1}>{user.name}</Text>
            <View style={styles.userRoleRow}>
              <View style={[styles.userRoleBadge, { backgroundColor: roleConfig.bg }]}>
                <Text style={[styles.userRoleText, { color: roleConfig.text }]}>{roleConfig.label}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Task stats */}
        <View style={styles.statsRow}>
          <View style={[styles.statChip, { backgroundColor: colors.secondary }]}>
            <Text style={[styles.statNum, { color: colors.primary }]}>{totalCount}</Text>
            <Text style={[styles.statLabel, { color: colors.primary }]}>Tasks</Text>
          </View>
          <View style={[styles.statChip, { backgroundColor: colors.lowBg }]}>
            <Text style={[styles.statNum, { color: colors.low }]}>{completedCount}</Text>
            <Text style={[styles.statLabel, { color: colors.low }]}>Done</Text>
          </View>
        </View>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        {/* Nav items */}
        <ScrollView style={styles.navList} showsVerticalScrollIndicator={false}>
          {NAV_ITEMS.filter((item) => item.roles.includes(user.role)).map((item, index, filtered) => {
            const active = pathname === item.match || (item.match === "/" && pathname === "");
            const prevItem = filtered[index - 1];
            const sectionChanged = item.section !== prevItem?.section;
            const labelText = SECTION_LABELS[item.section];
            const showSectionHeader = sectionChanged && !!labelText;
            return (
              <React.Fragment key={item.label}>
                {showSectionHeader && (
                  <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>{labelText}</Text>
                )}
                <TouchableOpacity
                  style={[
                    styles.navItem,
                    active && { backgroundColor: colors.secondary },
                  ]}
                  onPress={() => navigate(item.href)}
                  activeOpacity={0.7}
                >
                  <View
                    style={[
                      styles.navIconWrap,
                      { backgroundColor: active ? colors.primary : colors.muted },
                    ]}
                  >
                    <Feather
                      name={item.icon}
                      size={16}
                      color={active ? "#FFFFFF" : colors.mutedForeground}
                    />
                  </View>
                  <Text
                    style={[
                      styles.navLabel,
                      { color: active ? colors.primary : colors.foreground },
                      active && { fontFamily: "Inter_700Bold" },
                    ]}
                  >
                    {item.label}
                  </Text>
                  {active && (
                    <View style={[styles.activeBar, { backgroundColor: colors.primary }]} />
                  )}
                </TouchableOpacity>
              </React.Fragment>
            );
          })}
        </ScrollView>

        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        {/* Logout */}
        <TouchableOpacity style={styles.logoutRow} onPress={handleLogout} activeOpacity={0.7}>
          <View style={[styles.navIconWrap, { backgroundColor: colors.highBg }]}>
            <Feather name="log-out" size={16} color={colors.high} />
          </View>
          <Text style={[styles.navLabel, { color: colors.high }]}>Log Out</Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  drawer: {
    position: "absolute",
    top: 0,
    left: 0,
    bottom: 0,
    shadowColor: "#000",
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 20,
    paddingHorizontal: 16,
  },
  drawerHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
    gap: 8,
  },
  logoChip: {
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  logoText: {
    color: "#FFFFFF",
    fontFamily: "Inter_700Bold",
    fontSize: 13,
  },
  logoLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    flex: 1,
  },
  closeBtn: {
    padding: 4,
  },
  userCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    padding: 12,
    gap: 10,
    marginBottom: 12,
    borderWidth: 1,
  },
  userAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },
  userInitials: {
    color: "#FFFFFF",
    fontFamily: "Inter_700Bold",
    fontSize: 16,
  },
  userInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
  },
  userRoleRow: {
    flexDirection: "row",
    marginTop: 4,
  },
  userRoleBadge: {
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  userRoleText: {
    fontSize: 11,
    fontFamily: "Inter_700Bold",
  },
  statsRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
  },
  statChip: {
    flex: 1,
    borderRadius: 10,
    padding: 10,
    alignItems: "center",
  },
  statNum: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  statLabel: {
    fontSize: 10,
    fontFamily: "Inter_500Medium",
    marginTop: 1,
  },
  divider: {
    height: 1,
    marginVertical: 12,
  },
  navList: {
    gap: 4,
  },
  sectionLabel: {
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 2,
  },
  navItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 11,
  },
  navIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  navLabel: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    flex: 1,
  },
  activeBar: {
    width: 4,
    height: 20,
    borderRadius: 2,
  },
  logoutRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 11,
    marginTop: 4,
  },
});
