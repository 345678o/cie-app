import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HamburgerButton } from "@/components/HamburgerButton";
import { useNotifications } from "@/context/NotificationContext";
import { useUser } from "@/context/UserContext";
import { useColors } from "@/hooks/useColors";

interface Announcement {
  id: string;
  title: string;
  content: string;
  author: string;
  authorInitials: string;
  authorColor: string;
  authorRole: "admin" | "lead" | "member";
  category: string;
  createdAt: string;
}

const SAMPLE: Announcement[] = [
  {
    id: "1",
    title: "Q2 Hackathon — Save the Date 🚀",
    content:
      "We're hosting our Q2 Hackathon on June 14–15. All verticals are encouraged to participate. Register your team by June 1 via the portal. Exciting prizes await the top 3 teams!",
    author: "Arjun Kapoor",
    authorInitials: "AK",
    authorColor: "#7C3AED",
    authorRole: "admin",
    category: "Event",
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "2",
    title: "New Task Workflow Guidelines",
    content:
      "Starting next week, all tasks must include a deadline and be assigned to a vertical before they go active. Please update any open tasks accordingly. Reach out to your Lead if you need help.",
    author: "Sneha Patel",
    authorInitials: "SP",
    authorColor: "#1D4ED8",
    authorRole: "lead",
    category: "Operations",
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "3",
    title: "Welcome to the New CIE App",
    content:
      "We've launched the official CIE Task Manager. You can now track tasks, view stats, and stay updated on announcements — all from one place. Download the app and onboard your team today.",
    author: "Jordan Lee",
    authorInitials: "JL",
    authorColor: "#22C55E",
    authorRole: "lead",
    category: "General",
    createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
  },
];

const CATEGORY_COLORS: Record<string, { bg: string; text: string }> = {
  Event:      { bg: "#EDE9FE", text: "#7C3AED" },
  Operations: { bg: "#FEF3C7", text: "#B45309" },
  General:    { bg: "#DCFCE7", text: "#15803D" },
  Urgent:     { bg: "#FEE2E2", text: "#DC2626" },
};

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const d = Math.floor(diff / 86400000);
  if (d === 0) return "Today";
  if (d === 1) return "Yesterday";
  return `${d} days ago`;
}

export default function AnnouncementsScreen() {
  const colors = useColors();
  const { user, isAdmin, isLead } = useUser();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const { addNotification } = useNotifications();

  const [announcements, setAnnouncements] = useState<Announcement[]>(SAMPLE);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ title: "", content: "", category: "General" });
  const [expanded, setExpanded] = useState<string | null>(null);

  const canPost = isAdmin || isLead;

  const CATEGORIES = ["General", "Event", "Operations", "Urgent"];

  function canDelete(item: Announcement) {
    if (isAdmin) return true;
    if (isLead && item.author === user.name) return true;
    return false;
  }

  function handlePost() {
    if (!form.title.trim() || !form.content.trim()) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const next: Announcement = {
      id: Date.now().toString(),
      title: form.title.trim(),
      content: form.content.trim(),
      author: user.name,
      authorInitials: user.initials,
      authorColor: user.color,
      authorRole: user.role,
      category: form.category,
      createdAt: new Date().toISOString(),
    };
    setAnnouncements([next, ...announcements]);
    addNotification({
      type: "announcement",
      title: next.title,
      body: next.content.length > 100 ? next.content.slice(0, 97) + "…" : next.content,
      href: "/announcements",
    });
    setForm({ title: "", content: "", category: "General" });
    setShowModal(false);
  }

  function confirmDelete(id: string) {
    if (Platform.OS === "web") {
      if (window.confirm("Delete this announcement?")) {
        setAnnouncements((prev) => prev.filter((a) => a.id !== id));
      }
      return;
    }
    Alert.alert("Delete", "Remove this announcement?", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => setAnnouncements((prev) => prev.filter((a) => a.id !== id)) },
    ]);
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <View style={styles.titleRow}>
          <HamburgerButton />
          <Text style={[styles.title, { color: colors.foreground }]}>Announcements</Text>
        </View>
        {canPost && (
          <TouchableOpacity
            style={[styles.addBtn, { backgroundColor: colors.primary }]}
            onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); setShowModal(true); }}
          >
            <Feather name="plus" size={18} color="#FFF" />
          </TouchableOpacity>
        )}
      </View>

      {/* Role notice for members */}
      {!canPost && (
        <View style={[styles.noticeBanner, { backgroundColor: colors.muted }]}>
          <Feather name="info" size={13} color={colors.mutedForeground} />
          <Text style={[styles.noticeText, { color: colors.mutedForeground }]}>
            Members can read announcements. Leads & Admins can post.
          </Text>
        </View>
      )}

      <FlatList
        data={announcements}
        keyExtractor={(a) => a.id}
        contentContainerStyle={{ padding: 20, paddingBottom: bottomPad + 32, gap: 14 }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="bell-off" size={40} color={colors.mutedForeground} style={{ opacity: 0.4 }} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No announcements</Text>
            {canPost && (
              <Text style={[styles.emptyDesc, { color: colors.mutedForeground }]}>Post one using the + button above.</Text>
            )}
          </View>
        }
        renderItem={({ item }) => {
          const cat = CATEGORY_COLORS[item.category] ?? CATEGORY_COLORS.General;
          const isExpanded = expanded === item.id;
          const deletable = canDelete(item);
          return (
            <TouchableOpacity
              style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={() => { Haptics.selectionAsync(); setExpanded(isExpanded ? null : item.id); }}
              activeOpacity={0.85}
            >
              <View style={styles.cardTop}>
                <View style={[styles.catBadge, { backgroundColor: cat.bg }]}>
                  <Text style={[styles.catText, { color: cat.text }]}>{item.category}</Text>
                </View>
                {deletable && (
                  <TouchableOpacity onPress={() => confirmDelete(item.id)} hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}>
                    <Feather name="trash-2" size={14} color={colors.mutedForeground} />
                  </TouchableOpacity>
                )}
              </View>

              <Text style={[styles.cardTitle, { color: colors.foreground }]}>{item.title}</Text>
              <Text
                style={[styles.cardContent, { color: colors.mutedForeground }]}
                numberOfLines={isExpanded ? undefined : 2}
              >
                {item.content}
              </Text>
              {!isExpanded && item.content.length > 120 && (
                <Text style={[styles.readMore, { color: colors.primary }]}>Read more</Text>
              )}

              <View style={styles.cardFooter}>
                <View style={[styles.authorAvatar, { backgroundColor: item.authorColor }]}>
                  <Text style={styles.authorInitials}>{item.authorInitials}</Text>
                </View>
                <Text style={[styles.authorName, { color: colors.mutedForeground }]}>{item.author}</Text>
                <Text style={[styles.dot, { color: colors.mutedForeground }]}>·</Text>
                <Text style={[styles.timeAgo, { color: colors.mutedForeground }]}>{timeAgo(item.createdAt)}</Text>
              </View>
            </TouchableOpacity>
          );
        }}
      />

      {/* Create Modal — only for admin / lead */}
      {canPost && (
        <Modal visible={showModal} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowModal(false)}>
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
            <View style={[styles.modal, { backgroundColor: colors.background }]}>
              <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
                <TouchableOpacity onPress={() => setShowModal(false)}>
                  <Text style={[styles.modalCancel, { color: colors.mutedForeground }]}>Cancel</Text>
                </TouchableOpacity>
                <Text style={[styles.modalTitle, { color: colors.foreground }]}>New Announcement</Text>
                <TouchableOpacity onPress={handlePost} disabled={!form.title.trim() || !form.content.trim()}>
                  <Text style={[styles.modalPost, { color: form.title.trim() && form.content.trim() ? colors.primary : colors.mutedForeground }]}>
                    Post
                  </Text>
                </TouchableOpacity>
              </View>

              <ScrollView contentContainerStyle={{ padding: 20, gap: 18 }} showsVerticalScrollIndicator={false}>
                <View>
                  <Text style={[styles.label, { color: colors.mutedForeground }]}>TITLE</Text>
                  <TextInput
                    style={[styles.input, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
                    placeholder="Announcement title"
                    placeholderTextColor={colors.mutedForeground}
                    value={form.title}
                    onChangeText={(v) => setForm({ ...form, title: v })}
                  />
                </View>
                <View>
                  <Text style={[styles.label, { color: colors.mutedForeground }]}>CONTENT</Text>
                  <TextInput
                    style={[styles.input, styles.textArea, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
                    placeholder="Write your announcement..."
                    placeholderTextColor={colors.mutedForeground}
                    value={form.content}
                    onChangeText={(v) => setForm({ ...form, content: v })}
                    multiline
                    numberOfLines={5}
                    textAlignVertical="top"
                  />
                </View>
                <View>
                  <Text style={[styles.label, { color: colors.mutedForeground }]}>CATEGORY</Text>
                  <View style={styles.catRow}>
                    {CATEGORIES.map((c) => {
                      const cat = CATEGORY_COLORS[c] ?? CATEGORY_COLORS.General;
                      const active = form.category === c;
                      return (
                        <TouchableOpacity
                          key={c}
                          style={[styles.catChip, { backgroundColor: active ? cat.bg : colors.muted, borderColor: active ? cat.text : "transparent", borderWidth: 1.5 }]}
                          onPress={() => setForm({ ...form, category: c })}
                        >
                          <Text style={[styles.catChipText, { color: active ? cat.text : colors.mutedForeground }]}>{c}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              </ScrollView>
            </View>
          </KeyboardAvoidingView>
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
  addBtn: { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  noticeBanner: {
    flexDirection: "row", alignItems: "center", gap: 8,
    marginHorizontal: 20, marginTop: 12, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9,
  },
  noticeText: { fontSize: 12, fontFamily: "Inter_400Regular", flex: 1 },
  card: { borderRadius: 16, padding: 16, borderWidth: 1, gap: 10 },
  cardTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  catBadge: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  catText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  cardTitle: { fontSize: 16, fontFamily: "Inter_700Bold", lineHeight: 22 },
  cardContent: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 21 },
  readMore: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  cardFooter: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 },
  authorAvatar: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  authorInitials: { color: "#FFF", fontSize: 9, fontFamily: "Inter_700Bold" },
  authorName: { fontSize: 12, fontFamily: "Inter_500Medium" },
  dot: { fontSize: 12 },
  timeAgo: { fontSize: 12, fontFamily: "Inter_400Regular" },
  empty: { alignItems: "center", paddingTop: 80, gap: 10 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  emptyDesc: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  modal: { flex: 1 },
  modalHeader: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalTitle: { fontSize: 16, fontFamily: "Inter_700Bold" },
  modalCancel: { fontSize: 15, fontFamily: "Inter_400Regular" },
  modalPost: { fontSize: 15, fontFamily: "Inter_700Bold" },
  label: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8, marginBottom: 8 },
  input: { borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 15, fontFamily: "Inter_400Regular" },
  textArea: { minHeight: 120, paddingTop: 12 },
  catRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  catChip: { borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7 },
  catChipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
});
