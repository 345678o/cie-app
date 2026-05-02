import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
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
import { useNotifications } from "@/context/NotificationContext";
import type { NotifType } from "@/context/NotificationContext";
import { useColors } from "@/hooks/useColors";

const TYPE_CONFIG: Record<NotifType, { icon: React.ComponentProps<typeof Feather>["name"]; bg: string; color: string; label: string }> = {
  announcement: { icon: "bell",         bg: "#EDE9FE", color: "#7C3AED", label: "Announcement" },
  event:        { icon: "calendar",      bg: "#DBEAFE", color: "#1D4ED8", label: "Event"        },
  task:         { icon: "check-square",  bg: "#DCFCE7", color: "#15803D", label: "Task"         },
  system:       { icon: "info",          bg: "#F3F4F6", color: "#6B7280", label: "System"       },
};

type FilterType = "All" | NotifType;
const FILTERS: FilterType[] = ["All", "announcement", "event", "task", "system"];
const FILTER_LABELS: Record<FilterType, string> = {
  All: "All",
  announcement: "Posts",
  event: "Events",
  task: "Tasks",
  system: "System",
};

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1)  return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d === 1) return "Yesterday";
  return `${d}d ago`;
}

export default function NotificationsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const { notifications, unreadCount, markRead, markAllRead, removeNotification, clearAll } = useNotifications();
  const [filter, setFilter] = useState<FilterType>("All");

  const filtered = filter === "All"
    ? notifications
    : notifications.filter((n) => n.type === filter);

  function handleTap(id: string, href?: string) {
    Haptics.selectionAsync();
    markRead(id);
    if (href) {
      router.push(href as any);
    }
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <View style={styles.headerLeft}>
          <HamburgerButton />
          <View>
            <Text style={[styles.title, { color: colors.foreground }]}>Notifications</Text>
            {unreadCount > 0 && (
              <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
                {unreadCount} unread
              </Text>
            )}
          </View>
        </View>
        <View style={styles.headerActions}>
          {unreadCount > 0 && (
            <TouchableOpacity
              onPress={() => { Haptics.selectionAsync(); markAllRead(); }}
              style={[styles.actionBtn, { backgroundColor: colors.secondary }]}
            >
              <Feather name="check-circle" size={14} color={colors.primary} />
              <Text style={[styles.actionBtnText, { color: colors.primary }]}>Mark all</Text>
            </TouchableOpacity>
          )}
          {notifications.length > 0 && (
            <TouchableOpacity
              onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); clearAll(); }}
              style={[styles.iconBtn, { backgroundColor: colors.muted }]}
            >
              <Feather name="trash-2" size={15} color={colors.mutedForeground} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Filter tabs */}
      <View style={[styles.filterRow, { borderBottomColor: colors.border }]}>
        {FILTERS.map((f) => {
          const active = filter === f;
          const cfg = f !== "All" ? TYPE_CONFIG[f] : null;
          const count = f === "All"
            ? notifications.filter((n) => !n.read).length
            : notifications.filter((n) => n.type === f && !n.read).length;
          return (
            <TouchableOpacity
              key={f}
              style={[
                styles.filterTab,
                active && [styles.filterTabActive, { borderBottomColor: colors.primary }],
              ]}
              onPress={() => { Haptics.selectionAsync(); setFilter(f); }}
            >
              <Text style={[
                styles.filterLabel,
                { color: active ? colors.primary : colors.mutedForeground,
                  fontFamily: active ? "Inter_600SemiBold" : "Inter_400Regular" },
              ]}>
                {FILTER_LABELS[f]}
              </Text>
              {count > 0 && (
                <View style={[styles.filterBadge, { backgroundColor: cfg?.color ?? colors.primary }]}>
                  <Text style={styles.filterBadgeText}>{count}</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* List */}
      <FlatList
        data={filtered}
        keyExtractor={(n) => n.id}
        contentContainerStyle={{ paddingVertical: 12, paddingBottom: bottomPad + 32 }}
        showsVerticalScrollIndicator={false}
        ItemSeparatorComponent={() => (
          <View style={[styles.separator, { backgroundColor: colors.border }]} />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={[styles.emptyIcon, { backgroundColor: colors.secondary }]}>
              <Feather name="bell-off" size={28} color={colors.primary} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>All caught up!</Text>
            <Text style={[styles.emptyDesc, { color: colors.mutedForeground }]}>
              No notifications here yet.
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const cfg = TYPE_CONFIG[item.type];
          return (
            <TouchableOpacity
              style={[
                styles.notifRow,
                !item.read && { backgroundColor: colors.accent + "44" },
              ]}
              onPress={() => handleTap(item.id, item.href)}
              activeOpacity={0.75}
            >
              {/* Unread dot */}
              <View style={styles.dotCol}>
                {!item.read && (
                  <View style={[styles.unreadDot, { backgroundColor: colors.primary }]} />
                )}
              </View>

              {/* Icon */}
              <View style={[styles.notifIcon, { backgroundColor: cfg.bg }]}>
                <Feather name={cfg.icon} size={16} color={cfg.color} />
              </View>

              {/* Content */}
              <View style={styles.notifContent}>
                <View style={styles.notifTopRow}>
                  <View style={[styles.typePill, { backgroundColor: cfg.bg }]}>
                    <Text style={[styles.typePillText, { color: cfg.color }]}>{cfg.label}</Text>
                  </View>
                  <Text style={[styles.timeText, { color: colors.mutedForeground }]}>
                    {timeAgo(item.createdAt)}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.notifTitle,
                    { color: colors.foreground,
                      fontFamily: item.read ? "Inter_500Medium" : "Inter_700Bold" },
                  ]}
                  numberOfLines={1}
                >
                  {item.title}
                </Text>
                <Text style={[styles.notifBody, { color: colors.mutedForeground }]} numberOfLines={2}>
                  {item.body}
                </Text>
              </View>

              {/* Dismiss */}
              <TouchableOpacity
                onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); removeNotification(item.id); }}
                hitSlop={{ top: 10, right: 10, bottom: 10, left: 10 }}
              >
                <Feather name="x" size={14} color={colors.mutedForeground} />
              </TouchableOpacity>
            </TouchableOpacity>
          );
        }}
      />

      {/* Notification preferences banner */}
      <View style={[styles.prefBanner, { backgroundColor: colors.card, borderTopColor: colors.border }]}>
        <Feather name="settings" size={14} color={colors.mutedForeground} />
        <Text style={[styles.prefText, { color: colors.mutedForeground }]}>
          Push, email & SMS preferences can be managed in{" "}
          <Text
            style={{ color: colors.primary, fontFamily: "Inter_600SemiBold" }}
            onPress={() => router.push("/settings" as any)}
          >
            Settings
          </Text>
        </Text>
      </View>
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
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  title: { fontSize: 22, fontFamily: "Inter_700Bold" },
  subtitle: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  actionBtn: {
    flexDirection: "row", alignItems: "center", gap: 5,
    borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7,
  },
  actionBtnText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  iconBtn: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  filterRow: {
    flexDirection: "row",
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
  },
  filterTab: {
    flex: 1, alignItems: "center", justifyContent: "center",
    paddingVertical: 12, flexDirection: "row", gap: 5, borderBottomWidth: 2, borderBottomColor: "transparent",
  },
  filterTabActive: {},
  filterLabel: { fontSize: 12 },
  filterBadge: { borderRadius: 10, paddingHorizontal: 5, paddingVertical: 1, minWidth: 18, alignItems: "center" },
  filterBadgeText: { color: "#FFF", fontSize: 9, fontFamily: "Inter_700Bold" },
  separator: { height: StyleSheet.hairlineWidth, marginHorizontal: 20 },
  notifRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  dotCol: { width: 8, paddingTop: 4, alignItems: "center" },
  unreadDot: { width: 7, height: 7, borderRadius: 4 },
  notifIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  notifContent: { flex: 1, gap: 4 },
  notifTopRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  typePill: { borderRadius: 20, paddingHorizontal: 8, paddingVertical: 2 },
  typePillText: { fontSize: 10, fontFamily: "Inter_600SemiBold" },
  timeText: { fontSize: 11, fontFamily: "Inter_400Regular" },
  notifTitle: { fontSize: 14, lineHeight: 20 },
  notifBody: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 18 },
  empty: { alignItems: "center", paddingTop: 80, gap: 12 },
  emptyIcon: { width: 64, height: 64, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  emptyDesc: { fontSize: 14, fontFamily: "Inter_400Regular" },
  prefBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  prefText: { flex: 1, fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 18 },
});
