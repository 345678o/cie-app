import AsyncStorage from "@react-native-async-storage/async-storage";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Dimensions,
  PanResponder,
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
import { useTheme } from "@/context/ThemeContext";
import { useUser } from "@/context/UserContext";
import type { CIEUser, Role, MemberStatus } from "@/context/UserContext";
import { THEMES, ThemeKey } from "@/constants/colors";
import { useColors } from "@/hooks/useColors";

const { width } = Dimensions.get("window");
const ONBOARDED_KEY = "@cie_onboarded";
const TASKS_KEY     = "@cie_tasks";
const USER_KEY      = "@cie_user";
const TAB_BAR_HEIGHT = 60;

const CARD_W   = Math.min(220, width * 0.56);
const CARD_H   = CARD_W * 1.42;
const STRING_H = 110;
const PIVOT_H  = STRING_H + CARD_H;

const ROLE_CONFIG: Record<Role, { label: string; bg: string; text: string; icon: React.ComponentProps<typeof Feather>["name"] }> = {
  admin:  { label: "Admin",  bg: "#EDE9FE", text: "#7C3AED", icon: "shield"  },
  lead:   { label: "Lead",   bg: "#DBEAFE", text: "#1D4ED8", icon: "star"    },
  member: { label: "Member", bg: "#F3F4F6", text: "#4B5563", icon: "user"    },
};

const STATUS_CONFIG: Record<MemberStatus, { label: string; bg: string; text: string; dot: string; icon: React.ComponentProps<typeof Feather>["name"] }> = {
  active:   { label: "Active",   bg: "#DCFCE7", text: "#15803D", dot: "#22C55E", icon: "check-circle" },
  inactive: { label: "Inactive", bg: "#F3F4F6", text: "#6B7280", dot: "#9CA3AF", icon: "pause-circle" },
  alumni:   { label: "Alumni",   bg: "#FEF3C7", text: "#B45309", dot: "#F59E0B", icon: "award"        },
};

/* ─────────────────────────────────────────
   Lanyard strap — woven stripe pattern
───────────────────────────────────────── */
function Strap({ color }: { color: string }) {
  const stripes = 14;
  return (
    <View style={[ls.strap, { height: STRING_H }]}>
      {/* Main band */}
      <View style={[ls.band, { backgroundColor: color }]} />
      {/* Edge highlights */}
      <View style={[ls.edge, ls.edgeL, { backgroundColor: "rgba(255,255,255,0.3)" }]} />
      <View style={[ls.edge, ls.edgeR, { backgroundColor: "rgba(0,0,0,0.12)"       }]} />
      {/* Cross-stitches */}
      {Array.from({ length: stripes }).map((_, i) => (
        <View
          key={i}
          style={[
            ls.stitch,
            {
              top: (STRING_H / (stripes + 1)) * (i + 1),
              backgroundColor: "rgba(255,255,255,0.18)",
            },
          ]}
        />
      ))}
    </View>
  );
}

/* ─────────────────────────────────────────
   ID Card face
───────────────────────────────────────── */
function IDCard({ user }: { user: CIEUser }) {
  const rc = ROLE_CONFIG[user.role];
  const sc = STATUS_CONFIG[user.memberStatus ?? "active"];
  return (
    <View style={[cs.card, { width: CARD_W, height: CARD_H }]}>
      {/* Hole */}
      <View style={cs.hole} />

      {/* Header band */}
      <View style={[cs.header, { backgroundColor: "#7C3AED" }]}>
        {/* Shine */}
        <View style={cs.shine} />
        <View style={cs.headerRow}>
          <View style={cs.cieLogo}>
            <Text style={cs.cieLogoText}>CIE</Text>
          </View>
          <Text style={cs.headerTitle}>Member Card</Text>
        </View>
        {/* Status pill top-right */}
        <View style={[cs.statusPill, { backgroundColor: sc.dot }]}>
          <View style={cs.statusDotInner} />
          <Text style={cs.statusPillText}>{sc.label}</Text>
        </View>
      </View>

      {/* Avatar */}
      <View style={cs.avatarWrap}>
        <View style={[cs.avatar, { backgroundColor: user.color }]}>
          <Text style={cs.initials}>{user.initials}</Text>
        </View>
        {/* Status dot */}
        <View style={[cs.onlineDot, { backgroundColor: sc.dot }]} />
      </View>

      {/* Name & role */}
      <View style={cs.infoWrap}>
        <Text style={cs.name} numberOfLines={1}>{user.name}</Text>
        <View style={[cs.rolePill, { backgroundColor: rc.bg }]}>
          <Feather name={rc.icon} size={10} color={rc.text} />
          <Text style={[cs.roleLabel, { color: rc.text }]}>{rc.label}</Text>
        </View>
        <Text style={cs.dept} numberOfLines={1}>{user.department}</Text>
        <Text style={cs.email} numberOfLines={1}>{user.email}</Text>
      </View>

      {/* Barcode strip */}
      <View style={cs.barcodeWrap}>
        <View style={cs.barcodeStrips}>
          {Array.from({ length: 24 }).map((_, i) => (
            <View
              key={i}
              style={[
                cs.barLine,
                {
                  width: i % 3 === 0 ? 3 : 1.5,
                  backgroundColor: i % 3 === 0 ? "#1C1917" : "#9CA3AF",
                },
              ]}
            />
          ))}
        </View>
        <Text style={cs.barcodeNum}>{user.memberId ?? `CIE-${new Date().getFullYear()}-${user.initials}`}</Text>
      </View>
    </View>
  );
}

/* ─────────────────────────────────────────
   Lanyard assembly (pivot + strap + card)
───────────────────────────────────────── */
function LanyardCard() {
  const { user } = useUser();
  const rotation     = useRef(new Animated.Value(0)).current;
  const currentAngle = useRef(0);
  const lastAngle    = useRef(0);
  const dragging     = useRef(false);
  const color        = "#7C3AED";

  useEffect(() => {
    const id = rotation.addListener(({ value }) => { currentAngle.current = value; });
    return () => rotation.removeListener(id);
  }, []);

  /* Entry swing */
  useEffect(() => {
    Animated.sequence([
      Animated.delay(250),
      Animated.spring(rotation, {
        toValue: 18,
        useNativeDriver: false,
        tension: 40,
        friction: 5,
      }),
      Animated.spring(rotation, {
        toValue: 0,
        useNativeDriver: false,
        tension: 30,
        friction: 5,
      }),
    ]).start();
  }, []);

  /* Idle gentle sway */
  useEffect(() => {
    let stopped = false;
    function sway() {
      if (stopped || dragging.current) return;
      Animated.sequence([
        Animated.timing(rotation, { toValue: 3,  duration: 2200, useNativeDriver: false }),
        Animated.timing(rotation, { toValue: -3, duration: 2200, useNativeDriver: false }),
      ]).start(() => { if (!stopped) sway(); });
    }
    const t = setTimeout(sway, 3500);
    return () => { stopped = true; clearTimeout(t); };
  }, []);

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        dragging.current = true;
        rotation.stopAnimation((v) => { lastAngle.current = v; });
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      },
      onPanResponderMove: (_, gs) => {
        const newAngle = lastAngle.current + gs.dx * 0.22;
        const clamped  = Math.max(-45, Math.min(45, newAngle));
        currentAngle.current = clamped;
        rotation.setValue(clamped);
      },
      onPanResponderRelease: (_, gs) => {
        dragging.current = false;
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        /* Throw + spring back */
        const throwTarget = Math.max(-50, Math.min(50,
          currentAngle.current + gs.vx * 18
        ));
        Animated.sequence([
          Animated.timing(rotation, {
            toValue: throwTarget,
            duration: 180,
            useNativeDriver: false,
          }),
          Animated.spring(rotation, {
            toValue: 0,
            useNativeDriver: false,
            tension: 28,
            friction: 5,
          }),
        ]).start();
      },
    })
  ).current;

  /* Rotation around top centre: shift down by half, rotate, shift back */
  const rotate = rotation.interpolate({
    inputRange: [-90, 0, 90],
    outputRange: ["-90deg", "0deg", "90deg"],
  });

  return (
    <View style={ps.lanyardOuter}>
      {/* Ceiling clip */}
      <View style={ps.clip}>
        <View style={ps.clipBar} />
      </View>

      {/* Pivoting assembly */}
      <Animated.View
        style={[
          ps.pivot,
          {
            height: PIVOT_H,
            transform: [
              { translateY: PIVOT_H / 2 },
              { rotate },
              { translateY: -(PIVOT_H / 2) },
            ],
          },
        ]}
        {...panResponder.panHandlers}
      >
        <Strap color={color} />
        <IDCard user={user} />
      </Animated.View>
    </View>
  );
}

/* ─────────────────────────────────────────
   Menu row
───────────────────────────────────────── */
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

/* ─────────────────────────────────────────
   Screen
───────────────────────────────────────── */
export default function ProfileScreen() {
  const colors      = useColors();
  const { themeKey, setTheme } = useTheme();
  const insets      = useSafeAreaInsets();
  const topPad      = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad   = Platform.OS === "web" ? 34 : insets.bottom;
  const { tasks }   = useTaskContext();
  const { user, setUser } = useUser();
  const [loggingOut, setLoggingOut] = useState(false);

  const completedCount  = tasks.filter((t) => t.status === "completed" || t.status === "approved").length;
  const inProgressCount = tasks.filter((t) => t.status === "in_progress").length;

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
    setUser({ role: newRole, color: ROLE_CONFIG[newRole].text });
  }

  function handleSwitchStatus(newStatus: MemberStatus) {
    Haptics.selectionAsync();
    setUser({ memberStatus: newStatus });
  }

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingTop: topPad + 12, paddingBottom: bottomPad + TAB_BAR_HEIGHT + 20 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.pageHeader}>
        <HamburgerButton />
        <Text style={[styles.pageTitle, { color: colors.foreground }]}>Profile</Text>
      </View>

      {/* ── Lanyard ID card ── */}
      <View style={[styles.lanyardBg, { backgroundColor: colors.secondary }]}>
        <LanyardCard />
        <Text style={[styles.dragHint, { color: colors.mutedForeground }]}>
          ↔  drag to swing
        </Text>
      </View>

      {/* Stats */}
      <View style={[styles.statsRow, { paddingHorizontal: 20, marginTop: 20 }]}>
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

      {/* Membership */}
      <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Membership</Text>
      <View style={[styles.menuCard, { backgroundColor: colors.card, borderColor: colors.border, marginBottom: 20 }]}>
        {/* Member ID row */}
        <View style={[styles.memberIdRow, { borderBottomColor: colors.border }]}>
          <View style={[styles.memberIdIcon, { backgroundColor: colors.secondary }]}>
            <Feather name="credit-card" size={16} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.memberIdLabel, { color: colors.mutedForeground }]}>Member ID</Text>
            <Text style={[styles.memberIdValue, { color: colors.foreground }]}>{user.memberId}</Text>
          </View>
          <TouchableOpacity
            onPress={() => {
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            }}
            style={[styles.copyBtn, { backgroundColor: colors.secondary }]}
          >
            <Feather name="copy" size={13} color={colors.primary} />
          </TouchableOpacity>
        </View>
        {/* Joined year row */}
        <View style={[styles.memberIdRow, { borderBottomColor: colors.border }]}>
          <View style={[styles.memberIdIcon, { backgroundColor: "#FEF3C7" }]}>
            <Feather name="calendar" size={16} color="#B45309" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.memberIdLabel, { color: colors.mutedForeground }]}>Member Since</Text>
            <Text style={[styles.memberIdValue, { color: colors.foreground }]}>{user.joinedYear ?? new Date().getFullYear()}</Text>
          </View>
        </View>
        {/* Status row */}
        <View style={[styles.memberIdRow, { borderBottomWidth: 0 }]}>
          <View style={[styles.memberIdIcon, { backgroundColor: STATUS_CONFIG[user.memberStatus ?? "active"].bg }]}>
            <Feather name={STATUS_CONFIG[user.memberStatus ?? "active"].icon} size={16} color={STATUS_CONFIG[user.memberStatus ?? "active"].text} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.memberIdLabel, { color: colors.mutedForeground }]}>Status</Text>
            <View style={styles.statusChipsRow}>
              {(["active","inactive","alumni"] as MemberStatus[]).map((s) => {
                const sc = STATUS_CONFIG[s];
                const active = (user.memberStatus ?? "active") === s;
                return (
                  <TouchableOpacity
                    key={s}
                    onPress={() => handleSwitchStatus(s)}
                    style={[
                      styles.statusChip,
                      {
                        backgroundColor: active ? sc.bg : colors.muted,
                        borderColor:     active ? sc.text : "transparent",
                        borderWidth:     active ? 1.5 : 0,
                      },
                    ]}
                  >
                    <View style={[styles.statusChipDot, { backgroundColor: sc.dot }]} />
                    <Text style={[styles.statusChipText, { color: active ? sc.text : colors.mutedForeground }]}>
                      {sc.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </View>
      </View>

      {/* Switch Role */}
      <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Switch Role (Demo)</Text>
      <View style={[styles.roleSwitch, { marginHorizontal: 20, marginBottom: 20 }]}>
        {(["admin","lead","member"] as Role[]).map((r) => {
          const c = ROLE_CONFIG[r];
          const active = user.role === r;
          return (
            <TouchableOpacity
              key={r}
              style={[
                styles.roleSwitchChip,
                {
                  backgroundColor: active ? c.bg  : colors.card,
                  borderColor:     active ? c.text : colors.border,
                  borderWidth:     active ? 2      : 1,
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

      {/* Theme Picker */}
      <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Appearance</Text>
      <View style={[styles.menuCard, { backgroundColor: colors.card, borderColor: colors.border, paddingVertical: 16, paddingHorizontal: 16 }]}>
        <Text style={[styles.menuLabel, { color: colors.foreground, marginBottom: 14 }]}>Colour Theme</Text>
        <View style={styles.themeGrid}>
          {(Object.keys(THEMES) as ThemeKey[]).map((key) => {
            const t = THEMES[key];
            const active = themeKey === key;
            return (
              <TouchableOpacity
                key={key}
                style={styles.themeSwatchWrap}
                onPress={() => {
                  Haptics.selectionAsync();
                  setTheme(key);
                }}
                activeOpacity={0.75}
              >
                <View
                  style={[
                    styles.themeSwatch,
                    { backgroundColor: t.swatch },
                    active && styles.themeSwatchActive,
                  ]}
                >
                  {active && (
                    <Feather name="check" size={14} color="#FFFFFF" />
                  )}
                </View>
                <Text
                  style={[
                    styles.themeSwatchLabel,
                    { color: active ? colors.primary : colors.mutedForeground,
                      fontFamily: active ? "Inter_600SemiBold" : "Inter_400Regular" },
                  ]}
                >
                  {t.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Account */}
      <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Account</Text>
      <View style={[styles.menuCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <MenuRow icon="bell"   label="Notifications"      onPress={() => {}} colors={colors} />
        <MenuRow icon="shield" label="Privacy & Security"  onPress={() => {}} colors={colors} />
      </View>

      {/* App */}
      <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>App</Text>
      <View style={[styles.menuCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <MenuRow icon="info"        label="Version"      value="1.0.0" colors={colors} />
        <MenuRow icon="help-circle" label="Help & Support" onPress={() => {}} colors={colors} />
      </View>

      {/* Danger */}
      <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Account Actions</Text>
      <View style={[styles.menuCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <MenuRow icon="trash-2" label="Clear All Data" onPress={handleClearData} destructive colors={colors} />
      </View>

      {/* Logout */}
      <View style={{ paddingHorizontal: 20, marginTop: 8 }}>
        <TouchableOpacity
          style={[styles.logoutBtn, { borderColor: colors.high, backgroundColor: colors.highBg }]}
          onPress={handleLogout}
          activeOpacity={0.8}
          disabled={loggingOut}
        >
          <Feather name="log-out" size={18} color={colors.high} />
          <Text style={[styles.logoutText, { color: colors.high }]}>
            {loggingOut ? "Logging out…" : "Log Out"}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

/* ─────────────────────────────────────────
   Lanyard / Strap styles
───────────────────────────────────────── */
const ls = StyleSheet.create({
  strap: {
    width: 28,
    alignSelf: "center",
    position: "relative",
    overflow: "hidden",
  },
  band: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 4,
  },
  edge: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 4,
  },
  edgeL: { left: 2 },
  edgeR: { right: 2 },
  stitch: {
    position: "absolute",
    left: 6,
    right: 6,
    height: 1.5,
    borderRadius: 1,
  },
});

/* ─────────────────────────────────────────
   ID Card styles
───────────────────────────────────────── */
const cs = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: "rgba(0,0,0,0.08)",
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 24,
    elevation: 12,
  },
  hole: {
    position: "absolute",
    top: -8,
    alignSelf: "center",
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#F0EDFC",
    borderWidth: 2,
    borderColor: "rgba(0,0,0,0.1)",
    zIndex: 10,
  },
  header: {
    paddingTop: 18,
    paddingBottom: 12,
    paddingHorizontal: 14,
    borderBottomWidth: 0,
  },
  shine: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: "60%",
    backgroundColor: "rgba(255,255,255,0.08)",
    borderBottomLeftRadius: 60,
    borderBottomRightRadius: 60,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 4,
  },
  cieLogo: {
    backgroundColor: "#F97316",
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.4)",
  },
  cieLogoText: {
    color: "#FFF",
    fontSize: 10,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.5,
  },
  headerTitle: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    letterSpacing: 0.5,
  },
  statusPill: {
    position: "absolute",
    top: 10,
    right: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 20,
    opacity: 0.92,
  },
  statusDotInner: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.8)",
  },
  statusPillText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.3,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  avatarWrap: {
    alignSelf: "center",
    marginTop: -22,
    marginBottom: 8,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 3,
    borderColor: "#FFFFFF",
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 6,
    elevation: 4,
  },
  initials: {
    color: "#FFFFFF",
    fontSize: 22,
    fontFamily: "Inter_700Bold",
  },
  onlineDot: {
    position: "absolute",
    bottom: 2,
    right: 2,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#22C55E",
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  infoWrap: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 14,
    paddingTop: 4,
    gap: 4,
  },
  name: {
    fontSize: 15,
    fontFamily: "Inter_700Bold",
    color: "#1C1917",
    letterSpacing: 0.1,
  },
  rolePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  roleLabel: {
    fontSize: 11,
    fontFamily: "Inter_700Bold",
  },
  dept: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    color: "#6B7280",
    letterSpacing: 0.2,
  },
  email: {
    fontSize: 10,
    fontFamily: "Inter_400Regular",
    color: "#9CA3AF",
  },
  barcodeWrap: {
    paddingHorizontal: 14,
    paddingBottom: 14,
    paddingTop: 10,
    alignItems: "center",
    gap: 4,
    borderTopWidth: 1,
    borderTopColor: "#F3F4F6",
  },
  barcodeStrips: {
    flexDirection: "row",
    alignItems: "flex-end",
    height: 32,
    gap: 2,
  },
  barLine: {
    height: "100%",
    borderRadius: 1,
  },
  barcodeNum: {
    fontSize: 9,
    fontFamily: "Inter_500Medium",
    color: "#9CA3AF",
    letterSpacing: 2,
  },
});

/* ─────────────────────────────────────────
   Pivot / outer styles
───────────────────────────────────────── */
const ps = StyleSheet.create({
  lanyardOuter: {
    alignItems: "center",
    paddingTop: 10,
    paddingBottom: 24,
  },
  clip: {
    alignItems: "center",
    marginBottom: 0,
    zIndex: 5,
  },
  clipBar: {
    width: 10,
    height: 20,
    backgroundColor: "#9CA3AF",
    borderRadius: 3,
    borderWidth: 1.5,
    borderColor: "#6B7280",
  },
  pivot: {
    alignItems: "center",
    justifyContent: "flex-start",
  },
});

/* ─────────────────────────────────────────
   Screen styles
───────────────────────────────────────── */
const styles = StyleSheet.create({
  container: { flex: 1 },
  pageHeader: {
    flexDirection: "row", alignItems: "center",
    gap: 12, paddingHorizontal: 20, marginBottom: 16,
  },
  pageTitle: { fontSize: 26, fontFamily: "Inter_700Bold" },
  lanyardBg: {
    borderRadius: 24,
    marginHorizontal: 20,
    paddingTop: 4,
    overflow: "visible",
  },
  dragHint: {
    textAlign: "center",
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    paddingBottom: 14,
    opacity: 0.7,
  },
  statsRow: { flexDirection: "row", gap: 10, marginBottom: 24 },
  statBox:  { flex: 1, borderRadius: 14, padding: 12, alignItems: "center" },
  statNum:  { fontSize: 22, fontFamily: "Inter_700Bold" },
  statLabel:{ fontSize: 10, fontFamily: "Inter_500Medium", marginTop: 2, textAlign: "center" },
  sectionLabel: {
    fontSize: 11, fontFamily: "Inter_600SemiBold",
    textTransform: "uppercase", letterSpacing: 0.8,
    paddingHorizontal: 20, marginBottom: 8,
  },
  roleSwitch:     { flexDirection: "row", gap: 8 },
  roleSwitchChip: {
    flex: 1, flexDirection: "row", alignItems: "center",
    justifyContent: "center", gap: 6, borderRadius: 12, paddingVertical: 10,
  },
  roleSwitchText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  menuCard: {
    marginHorizontal: 20, borderRadius: 16, borderWidth: 1,
    overflow: "hidden", marginBottom: 20,
  },
  menuRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 16, paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  menuLeft:  { flexDirection: "row", alignItems: "center", gap: 12 },
  menuIcon:  { width: 32, height: 32, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  menuLabel: { fontSize: 14, fontFamily: "Inter_500Medium" },
  menuRight: { flexDirection: "row", alignItems: "center", gap: 4 },
  menuValue: { fontSize: 13, fontFamily: "Inter_400Regular" },
  logoutBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 10, borderRadius: 16, borderWidth: 1.5, paddingVertical: 15,
  },
  logoutText: { fontSize: 15, fontFamily: "Inter_700Bold" },
  memberIdRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  memberIdIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  memberIdLabel: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    marginBottom: 2,
  },
  memberIdValue: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.5,
  },
  copyBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  statusChipsRow: {
    flexDirection: "row",
    gap: 6,
    marginTop: 6,
    flexWrap: "wrap",
  },
  statusChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
  },
  statusChipDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusChipText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  themeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  themeSwatchWrap: {
    alignItems: "center",
    gap: 6,
    width: 52,
  },
  themeSwatch: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 3,
  },
  themeSwatchActive: {
    borderWidth: 3,
    borderColor: "#FFFFFF",
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  themeSwatchLabel: {
    fontSize: 11,
    textAlign: "center",
  },
});
