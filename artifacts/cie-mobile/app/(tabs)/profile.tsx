import AsyncStorage from "@react-native-async-storage/async-storage";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HamburgerButton } from "@/components/HamburgerButton";
import { useTaskContext } from "@/context/TaskContext";
import { useUser } from "@/context/UserContext";
import type { Role } from "@/context/UserContext";
import { useColors } from "@/hooks/useColors";

const ONBOARDED_KEY = "@cie_onboarded";
const TASKS_KEY = "@cie_tasks";
const USER_KEY = "@cie_user";

const ROLE_CONFIG: Record<Role, { label: string; bg: string; text: string; icon: React.ComponentProps<typeof Feather>["name"] }> = {
  admin:  { label: "Admin",  bg: "#EDE9FE", text: "#7C3AED", icon: "shield" },
  lead:   { label: "Lead",   bg: "#DBEAFE", text: "#1D4ED8", icon: "star" },
  member: { label: "Member", bg: "#F3F4F6", text: "#4B5563", icon: "user" },
};

interface MenuRowProps {
  icon: React.ComponentProps<typeof Feather>["name"];
  label: string;
  value?: string;
  onPress?: () => void;
  destructive?: boolean;
  colors: ReturnType<typeof import("@/hooks/useColors").useColors>;
}

function MenuRow({ icon, label, value, onPress, destructive, colors }: MenuRowProps) {
  return (
    <TouchableOpacity
      style={[styles.menuRow, { borderBottomColor: colors.border }]}
      onPress={onPress}
      activeOpacity={0.6}
      disabled={!onPress}
    >
      <View style={styles.menuLeft}>
        <View style={[styles.menuIcon, { backgroundColor: destructive ? colors.highBg : colors.secondary }]}>
          <Feather name={icon} size={16} color={destructive ? colors.high : colors.primary} />
        </View>
        <Text style={[styles.menuLabel, { color: destructive ? colors.high : colors.foreground }]}>{label}</Text>
      </View>
      <View style={styles.menuRight}>
        {value ? <Text style={[styles.menuValue, { color: colors.mutedForeground }]}>{value}</Text> : null}
        {onPress && !destructive && <Feather name="chevron-right" size={16} color={colors.mutedForeground} />}
      </View>
    </TouchableOpacity>
  );
}

const TAB_BAR_HEIGHT = 60;

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const { tasks } = useTaskContext();
  const { user, setUser } = useUser();
  const [loggingOut, setLoggingOut] = useState(false);

  const completedCount = tasks.filter((t) => t.status === "completed" || t.status === "approved").length;
  const inProgressCount = tasks.filter((t) => t.status === "in_progress").length;

  const rc = ROLE_CONFIG[user.role];

  async function doLogout() {
    setLoggingOut(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    await AsyncStorage.multiRemove([ONBOARDED_KEY, USER_KEY]);
    router.replace("/");
  }

  function handleLogout() {
    if (Platform.OS === "web") {
      if (window.confirm("Are you sure you want to log out?")) { doLogout(); }
      return;
    }
    Alert.alert("Log Out", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Log Out", style: "destructive", onPress: doLogout },
    ]);
  }

  async function doClearData() {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    await AsyncStorage.multiRemove([ONBOARDED_KEY, TASKS_KEY, USER_KEY]);
    router.replace("/");
  }

  function handleClearData() {
    if (Platform.OS === "web") {
      if (window.confirm("This will delete all data and reset the app. This cannot be undone.")) { doClearData(); }
      return;
    }
    Alert.alert("Clear All Data", "This will delete all tasks and reset the app. This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      { text: "Clear Data", style: "destructive", onPress: doClearData },
    ]);
  }

  function handleSwitchRole(newRole: Role) {
    Haptics.selectionAsync();
    const newRc = ROLE_CONFIG[newRole];
    setUser({ role: newRole, color: newRc.text });
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingTop: topPad + 12, paddingBottom: bottomPad + TAB_BAR_HEIGHT + 20 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.pageHeader}>
        <HamburgerButton />
        <Text style={[styles.pageTitle, { color: colors.foreground }]}>Profile</Text>
      </View>

      {/* Avatar + name + role */}
      <View style={styles.avatarSection}>
        <View style={[styles.avatar, { backgroundColor: user.color }]}>
          <Text style={styles.avatarInitials}>{user.initials}</Text>
        </View>
        <Text style={[styles.name, { color: colors.foreground }]}>{user.name}</Text>
        <Text style={[styles.email, { color: colors.mutedForeground }]}>{user.email}</Text>
        <View style={styles.roleRow}>
          <View style={[styles.roleBadge, { backgroundColor: rc.bg }]}>
            <Feather name={rc.icon} size={12} color={rc.text} />
            <Text style={[styles.roleText, { color: rc.text }]}>{rc.label}</Text>
          </View>
          {user.department !== "General" && (
            <View style={[styles.deptBadge, { backgroundColor: colors.muted }]}>
              <Text style={[styles.deptText, { color: colors.mutedForeground }]}>{user.department}</Text>
            </View>
          )}
        </View>
      </View>

      {/* Stats row */}
      <View style={[styles.statsRow, { paddingHorizontal: 20 }]}>
        <View style={[styles.statBox, { backgroundColor: colors.secondary }]}>
          <Text style={[styles.statNum, { color: colors.primary }]}>{tasks.length}</Text>
          <Text style={[styles.statLabel, { color: colors.primary }]}>Total Tasks</Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.mediumBg }]}>
          <Text style={[styles.statNum, { color: colors.medium }]}>{inProgressCount}</Text>
          <Text style={[styles.statLabel, { color: colors.medium }]}>In Progress</Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: colors.lowBg }]}>
          <Text style={[styles.statNum, { color: colors.low }]}>{completedCount}</Text>
          <Text style={[styles.statLabel, { color: colors.low }]}>Completed</Text>
        </View>
      </View>

      {/* Switch Role (demo) */}
      <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Switch Role (Demo)</Text>
      <View style={[styles.roleSwitch, { marginHorizontal: 20, marginBottom: 20 }]}>
        {(["admin", "lead", "member"] as Role[]).map((r) => {
          const c = ROLE_CONFIG[r];
          const active = user.role === r;
          return (
            <TouchableOpacity
              key={r}
              style={[
                styles.roleSwitchChip,
                {
                  backgroundColor: active ? c.bg : colors.card,
                  borderColor: active ? c.text : colors.border,
                  borderWidth: active ? 2 : 1,
                },
              ]}
              onPress={() => handleSwitchRole(r)}
            >
              <Feather name={c.icon} size={14} color={active ? c.text : colors.mutedForeground} />
              <Text style={[styles.roleSwitchText, { color: active ? c.text : colors.mutedForeground }]}>{c.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Account section */}
      <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Account</Text>
      <View style={[styles.menuCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <MenuRow icon="bell" label="Notifications" onPress={() => {}} colors={colors} />
        <MenuRow icon="shield" label="Privacy & Security" onPress={() => {}} colors={colors} />
      </View>

      {/* App section */}
      <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>App</Text>
      <View style={[styles.menuCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <MenuRow icon="info" label="Version" value="1.0.0" colors={colors} />
        <MenuRow icon="help-circle" label="Help & Support" onPress={() => {}} colors={colors} />
      </View>

      {/* Danger section */}
      <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Account Actions</Text>
      <View style={[styles.menuCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <MenuRow icon="trash-2" label="Clear All Data" onPress={handleClearData} destructive colors={colors} />
      </View>

      {/* Logout button */}
      <View style={{ paddingHorizontal: 20, marginTop: 8 }}>
        <TouchableOpacity
          style={[styles.logoutBtn, { borderColor: colors.high, backgroundColor: colors.highBg }]}
          onPress={handleLogout}
          activeOpacity={0.8}
          disabled={loggingOut}
        >
          <Feather name="log-out" size={18} color={colors.high} />
          <Text style={[styles.logoutText, { color: colors.high }]}>{loggingOut ? "Logging out…" : "Log Out"}</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  pageTitle: { fontSize: 26, fontFamily: "Inter_700Bold", marginBottom: 20 },
  avatarSection: { alignItems: "center", marginBottom: 20, paddingHorizontal: 20 },
  avatar: { width: 80, height: 80, borderRadius: 40, alignItems: "center", justifyContent: "center", marginBottom: 12 },
  avatarInitials: { color: "#FFFFFF", fontSize: 28, fontFamily: "Inter_700Bold" },
  name: { fontSize: 20, fontFamily: "Inter_700Bold", marginBottom: 4 },
  email: { fontSize: 13, fontFamily: "Inter_400Regular", marginBottom: 10 },
  roleRow: { flexDirection: "row", gap: 8, alignItems: "center" },
  roleBadge: { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 5 },
  roleText: { fontSize: 12, fontFamily: "Inter_700Bold" },
  deptBadge: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5 },
  deptText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  statsRow: { flexDirection: "row", gap: 10, marginBottom: 24 },
  statBox: { flex: 1, borderRadius: 14, padding: 12, alignItems: "center" },
  statNum: { fontSize: 22, fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 10, fontFamily: "Inter_500Medium", marginTop: 2, textAlign: "center" },
  sectionLabel: {
    fontSize: 11, fontFamily: "Inter_600SemiBold", textTransform: "uppercase",
    letterSpacing: 0.8, paddingHorizontal: 20, marginBottom: 8,
  },
  roleSwitch: { flexDirection: "row", gap: 8 },
  roleSwitchChip: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 12, paddingVertical: 10 },
  roleSwitchText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  pageHeader: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 20, marginBottom: 20 },
  menuCard: { marginHorizontal: 20, borderRadius: 16, borderWidth: 1, overflow: "hidden", marginBottom: 20 },
  menuRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  menuLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  menuIcon: { width: 32, height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  menuLabel: { fontSize: 14, fontFamily: "Inter_500Medium" },
  menuRight: { flexDirection: "row", alignItems: "center", gap: 4 },
  menuValue: { fontSize: 13, fontFamily: "Inter_400Regular" },
  logoutBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 10, borderRadius: 16, borderWidth: 1.5, paddingVertical: 15,
  },
  logoutText: { fontSize: 15, fontFamily: "Inter_700Bold" },
});
