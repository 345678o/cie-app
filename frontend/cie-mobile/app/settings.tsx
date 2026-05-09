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
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HamburgerButton } from "@/components/HamburgerButton";
import { useUser } from "@/context/UserContext";
import { useColors } from "@/hooks/useColors";

const ONBOARDED_KEY = "@cie_onboarded";
const USER_KEY = "@cie_user";
const TASKS_KEY = "@cie_tasks";

interface ToggleRowProps {
  icon: React.ComponentProps<typeof Feather>["name"];
  label: string;
  description?: string;
  value: boolean;
  onToggle: (v: boolean) => void;
  colors: ReturnType<typeof import("@/hooks/useColors").useColors>;
}

function ToggleRow({ icon, label, description, value, onToggle, colors }: ToggleRowProps) {
  return (
    <View style={[row.wrap, { borderBottomColor: colors.border }]}>
      <View style={[row.iconWrap, { backgroundColor: colors.secondary }]}>
        <Feather name={icon} size={16} color={colors.primary} />
      </View>
      <View style={row.info}>
        <Text style={[row.label, { color: colors.foreground }]}>{label}</Text>
        {description && <Text style={[row.desc, { color: colors.mutedForeground }]}>{description}</Text>}
      </View>
      <Switch
        value={value}
        onValueChange={(v) => { Haptics.selectionAsync(); onToggle(v); }}
        trackColor={{ false: "#E7E5E4", true: "#C4B5FD" }}
        thumbColor={value ? "#7C3AED" : "#FFFFFF"}
        ios_backgroundColor="#E7E5E4"
      />
    </View>
  );
}

const row = StyleSheet.create({
  wrap: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, gap: 12 },
  iconWrap: { width: 32, height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  info: { flex: 1 },
  label: { fontSize: 14, fontFamily: "Inter_500Medium" },
  desc: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
});

interface NavRowProps {
  icon: React.ComponentProps<typeof Feather>["name"];
  label: string;
  value?: string;
  onPress?: () => void;
  destructive?: boolean;
  iconBg?: string;
  iconColor?: string;
  colors: ReturnType<typeof import("@/hooks/useColors").useColors>;
}

function NavRow({ icon, label, value, onPress, destructive, iconBg, iconColor, colors }: NavRowProps) {
  return (
    <TouchableOpacity
      style={[row.wrap, { borderBottomColor: colors.border }]}
      onPress={onPress}
      activeOpacity={onPress ? 0.6 : 1}
      disabled={!onPress}
    >
      <View style={[row.iconWrap, { backgroundColor: destructive ? colors.highBg : (iconBg ?? colors.secondary) }]}>
        <Feather name={icon} size={16} color={destructive ? colors.high : (iconColor ?? colors.primary)} />
      </View>
      <Text style={[row.label, { color: destructive ? colors.high : colors.foreground, flex: 1 }]}>{label}</Text>
      {value ? <Text style={[{ fontSize: 13, fontFamily: "Inter_400Regular", color: colors.mutedForeground }]}>{value}</Text> : null}
      {onPress && !destructive && <Feather name="chevron-right" size={16} color={colors.mutedForeground} />}
    </TouchableOpacity>
  );
}

const ROLE_CONFIG = {
  admin:  { label: "Admin",  bg: "#EDE9FE", text: "#7C3AED", icon: "shield" as const },
  lead:   { label: "Lead",   bg: "#DBEAFE", text: "#1D4ED8", icon: "star" as const },
  member: { label: "Member", bg: "#F3F4F6", text: "#4B5563", icon: "user" as const },
};

export default function SettingsScreen() {
  const colors = useColors();
  const { user } = useUser();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const [notifications, setNotifications] = useState(true);
  const [taskReminders, setTaskReminders] = useState(true);
  const [eventAlerts, setEventAlerts] = useState(true);
  const [announcementPush, setAnnouncementPush] = useState(false);
  const [haptics, setHaptics] = useState(true);
  const [compactView, setCompactView] = useState(false);

  const rc = ROLE_CONFIG[user.role];

  async function doReset() {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    await AsyncStorage.multiRemove([ONBOARDED_KEY, USER_KEY, TASKS_KEY]);
    router.replace("/");
  }

  function confirmReset() {
    if (Platform.OS === "web") {
      if (window.confirm("Reset app? All local data will be cleared.")) doReset();
      return;
    }
    Alert.alert("Reset App", "All local data will be cleared. This cannot be undone.", [
      { text: "Cancel", style: "cancel" },
      { text: "Reset", style: "destructive", onPress: doReset },
    ]);
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingTop: topPad + 12, paddingBottom: bottomPad + 32 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.pageHeader, { paddingHorizontal: 20, marginBottom: 20 }]}>
        <HamburgerButton />
        <Text style={[styles.title, { color: colors.foreground }]}>Settings</Text>
      </View>

      {/* Account card */}
      <View style={[styles.accountCard, { backgroundColor: colors.card, borderColor: colors.border, marginHorizontal: 20, marginBottom: 24 }]}>
        <View style={[styles.accountAvatar, { backgroundColor: user.color }]}>
          <Text style={styles.accountInitials}>{user.initials}</Text>
        </View>
        <View style={styles.accountInfo}>
          <Text style={[styles.accountName, { color: colors.foreground }]}>{user.name}</Text>
          <Text style={[styles.accountEmail, { color: colors.mutedForeground }]}>{user.email}</Text>
          <View style={[styles.rolePill, { backgroundColor: rc.bg }]}>
            <Feather name={rc.icon} size={11} color={rc.text} />
            <Text style={[styles.roleText, { color: rc.text }]}>{rc.label}</Text>
          </View>
        </View>
        <TouchableOpacity
          style={[styles.editBtn, { backgroundColor: colors.secondary }]}
          onPress={() => router.push("/(tabs)/profile")}
        >
          <Feather name="edit-2" size={14} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Notifications */}
      <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Notifications</Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <ToggleRow icon="bell" label="Push Notifications" description="Enable all notifications" value={notifications} onToggle={setNotifications} colors={colors} />
        <ToggleRow icon="check-circle" label="Task Reminders" description="Alerts before deadlines" value={taskReminders} onToggle={setTaskReminders} colors={colors} />
        <ToggleRow icon="calendar" label="Event Alerts" description="Upcoming event reminders" value={eventAlerts} onToggle={setEventAlerts} colors={colors} />
        <ToggleRow icon="message-square" label="Announcements" description="New announcement push" value={announcementPush} onToggle={setAnnouncementPush} colors={colors} />
      </View>

      {/* Preferences */}
      <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Preferences</Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <ToggleRow icon="zap" label="Haptic Feedback" description="Vibration on interactions" value={haptics} onToggle={setHaptics} colors={colors} />
        <ToggleRow icon="layout" label="Compact View" description="Denser task list layout" value={compactView} onToggle={setCompactView} colors={colors} />
      </View>

      {/* About */}
      <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>About</Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <NavRow icon="info" label="Version" value="1.0.0" colors={colors} />
        <NavRow icon="file-text" label="Terms of Service" onPress={() => {}} colors={colors} />
        <NavRow icon="shield" label="Privacy Policy" onPress={() => {}} colors={colors} />
        <NavRow icon="help-circle" label="Help & Support" onPress={() => {}} colors={colors} />
      </View>

      {/* Danger */}
      <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Danger Zone</Text>
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <NavRow icon="refresh-cw" label="Reset App Data" onPress={confirmReset} destructive colors={colors} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  pageHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  title: { fontSize: 22, fontFamily: "Inter_700Bold" },
  sectionLabel: {
    fontSize: 11, fontFamily: "Inter_600SemiBold", textTransform: "uppercase",
    letterSpacing: 0.8, paddingHorizontal: 20, marginBottom: 8, marginTop: 4,
  },
  card: { marginHorizontal: 20, borderRadius: 16, borderWidth: 1, overflow: "hidden", marginBottom: 8 },
  accountCard: {
    flexDirection: "row", alignItems: "center", gap: 14, borderRadius: 16, borderWidth: 1, padding: 14,
  },
  accountAvatar: { width: 50, height: 50, borderRadius: 25, alignItems: "center", justifyContent: "center" },
  accountInitials: { color: "#FFF", fontSize: 18, fontFamily: "Inter_700Bold" },
  accountInfo: { flex: 1, gap: 4 },
  accountName: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  accountEmail: { fontSize: 12, fontFamily: "Inter_400Regular" },
  rolePill: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 20, paddingHorizontal: 8, paddingVertical: 3, alignSelf: "flex-start" },
  roleText: { fontSize: 11, fontFamily: "Inter_700Bold" },
  editBtn: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
});
