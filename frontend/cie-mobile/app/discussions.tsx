import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useRef, useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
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
import { useUser } from "@/context/UserContext";
import { useColors } from "@/hooks/useColors";

interface Message {
  id: string;
  authorName: string;
  authorInitials: string;
  authorColor: string;
  text: string;
  createdAt: string;
  isOwn: boolean;
}

interface Channel {
  id: string;
  name: string;
  icon: React.ComponentProps<typeof Feather>["name"];
  description: string;
  color: string;
}

const CHANNELS: Channel[] = [
  { id: "general",     name: "general",      icon: "hash",       description: "General CIE discussions",         color: "#7C3AED" },
  { id: "technical",   name: "technical",    icon: "code",       description: "Tech stack, code & dev topics",    color: "#1D4ED8" },
  { id: "design",      name: "design",       icon: "pen-tool",   description: "UI/UX, branding & visual work",    color: "#DB2777" },
  { id: "events",      name: "events",       icon: "calendar",   description: "Event planning & coordination",    color: "#059669" },
  { id: "finance",     name: "finance",      icon: "dollar-sign",description: "Budget, reimbursements & funding", color: "#D97706" },
  { id: "social",      name: "social",       icon: "coffee",     description: "Off-topic, memes & fun stuff",     color: "#F97316" },
];

const now = Date.now();
const SEED_MESSAGES: Record<string, Message[]> = {
  general: [
    { id: "g1", authorName: "Arjun Kapoor",   authorInitials: "AK", authorColor: "#7C3AED", text: "Hey everyone! Welcome to the CIE group chat. Feel free to use this space for quick updates and discussions 👋", createdAt: new Date(now - 3 * 86400000).toISOString(), isOwn: false },
    { id: "g2", authorName: "Sneha Patel",     authorInitials: "SP", authorColor: "#1D4ED8", text: "Thanks Arjun! This is going to be super helpful for the team.", createdAt: new Date(now - 2 * 86400000).toISOString(), isOwn: false },
    { id: "g3", authorName: "Jordan Lee",      authorInitials: "JL", authorColor: "#22C55E", text: "Quick reminder: the all-hands meeting is this Friday at 5:30 PM. Please confirm your attendance.", createdAt: new Date(now - 86400000).toISOString(), isOwn: false },
    { id: "g4", authorName: "Priya Nair",      authorInitials: "PN", authorColor: "#F59E0B", text: "Confirmed! Will be there 🙌", createdAt: new Date(now - 80000000).toISOString(), isOwn: false },
    { id: "g5", authorName: "Casey Wong",      authorInitials: "CW", authorColor: "#E11D48", text: "Same here. Should we bring our semester progress slides?", createdAt: new Date(now - 7200000).toISOString(), isOwn: false },
  ],
  technical: [
    { id: "t1", authorName: "Jordan Lee",      authorInitials: "JL", authorColor: "#22C55E", text: "We're moving the dashboard from vanilla JS to React + TypeScript this sprint. Here's the plan: https://figma.com/cie-tech", createdAt: new Date(now - 4 * 86400000).toISOString(), isOwn: false },
    { id: "t2", authorName: "Dev Mehta",       authorInitials: "DM", authorColor: "#8B5CF6", text: "Love it. Should we use Vite or Next.js? I'd lean Next for the SEO benefits.", createdAt: new Date(now - 3 * 86400000).toISOString(), isOwn: false },
    { id: "t3", authorName: "Jordan Lee",      authorInitials: "JL", authorColor: "#22C55E", text: "Let's go with Next.js. The team already knows it from last semester.", createdAt: new Date(now - 2 * 86400000).toISOString(), isOwn: false },
    { id: "t4", authorName: "Isha Reddy",      authorInitials: "IR", authorColor: "#0284C7", text: "Also — we need to set up the CI/CD pipeline. I can handle that if someone pairs with me.", createdAt: new Date(now - 86400000).toISOString(), isOwn: false },
  ],
  design: [
    { id: "d1", authorName: "Sneha Patel",     authorInitials: "SP", authorColor: "#1D4ED8", text: "Shared the updated brand guidelines in the shared Drive. Please use the new typography scale from now on.", createdAt: new Date(now - 5 * 86400000).toISOString(), isOwn: false },
    { id: "d2", authorName: "Kabir Singh",     authorInitials: "KS", authorColor: "#7C3AED", text: "The new Inter + Space Grotesk pairing looks really clean 🔥", createdAt: new Date(now - 4 * 86400000).toISOString(), isOwn: false },
    { id: "d3", authorName: "Sneha Patel",     authorInitials: "SP", authorColor: "#1D4ED8", text: "Also reviewing the onboarding screens this week — feedback welcome! Drop comments directly in Figma.", createdAt: new Date(now - 86400000).toISOString(), isOwn: false },
  ],
  events: [
    { id: "e1", authorName: "Arjun Kapoor",   authorInitials: "AK", authorColor: "#7C3AED", text: "Hackathon logistics update: Venue confirmed (Main Auditorium). Catering budget approved. Need 5 volunteers for registration desk.", createdAt: new Date(now - 6 * 86400000).toISOString(), isOwn: false },
    { id: "e2", authorName: "Priya Nair",      authorInitials: "PN", authorColor: "#F59E0B", text: "I can volunteer! Putting my name down for Friday setup and Saturday check-in.", createdAt: new Date(now - 5 * 86400000).toISOString(), isOwn: false },
    { id: "e3", authorName: "Rohan Gupta",     authorInitials: "RG", authorColor: "#059669", text: "Count me in too. Do we need to bring anything specific?", createdAt: new Date(now - 4 * 86400000).toISOString(), isOwn: false },
    { id: "e4", authorName: "Arjun Kapoor",   authorInitials: "AK", authorColor: "#7C3AED", text: "Just bring your CIE T-shirt. I'll share the volunteer brief doc by EOD tomorrow.", createdAt: new Date(now - 3 * 86400000).toISOString(), isOwn: false },
  ],
  finance: [
    { id: "f1", authorName: "Arjun Kapoor",   authorInitials: "AK", authorColor: "#7C3AED", text: "Q2 budget overview is ready. We have ₹45,000 allocated for events this semester. Hackathon: ₹20k, workshops: ₹15k, social: ₹10k.", createdAt: new Date(now - 7 * 86400000).toISOString(), isOwn: false },
    { id: "f2", authorName: "Jordan Lee",      authorInitials: "JL", authorColor: "#22C55E", text: "Can we request an additional ₹5k for design tools? We need Figma org seats.", createdAt: new Date(now - 5 * 86400000).toISOString(), isOwn: false },
    { id: "f3", authorName: "Arjun Kapoor",   authorInitials: "AK", authorColor: "#7C3AED", text: "Approved! Submit the request via the finance form and I'll sign off by Friday.", createdAt: new Date(now - 4 * 86400000).toISOString(), isOwn: false },
  ],
  social: [
    { id: "s1", authorName: "Casey Wong",      authorInitials: "CW", authorColor: "#E11D48", text: "Who's up for a team dinner after the hackathon? 🍕", createdAt: new Date(now - 2 * 86400000).toISOString(), isOwn: false },
    { id: "s2", authorName: "Kabir Singh",     authorInitials: "KS", authorColor: "#7C3AED", text: "IN! Pizza or biryani — the real question 🤔", createdAt: new Date(now - 86400000).toISOString(), isOwn: false },
    { id: "s3", authorName: "Isha Reddy",      authorInitials: "IR", authorColor: "#0284C7", text: "Both. Final answer. 😂", createdAt: new Date(now - 43200000).toISOString(), isOwn: false },
    { id: "s4", authorName: "Priya Nair",      authorInitials: "PN", authorColor: "#F59E0B", text: "Agreed, we earned it 🏆", createdAt: new Date(now - 3600000).toISOString(), isOwn: false },
  ],
};

function formatMsgTime(iso: string) {
  const d = new Date(iso);
  const diff = Date.now() - d.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1)  return "now";
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default function DiscussionsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const { user } = useUser();

  const [activeChannel, setActiveChannel] = useState<string>("general");
  const [messages, setMessages] = useState<Record<string, Message[]>>(SEED_MESSAGES);
  const [text, setText] = useState("");
  const listRef = useRef<FlatList>(null);

  const channel = CHANNELS.find((c) => c.id === activeChannel)!;
  const threadMessages = messages[activeChannel] ?? [];

  function sendMessage() {
    if (!text.trim()) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const msg: Message = {
      id: Date.now().toString(),
      authorName: user.name,
      authorInitials: user.initials,
      authorColor: user.color,
      text: text.trim(),
      createdAt: new Date().toISOString(),
      isOwn: true,
    };
    setMessages((prev) => ({ ...prev, [activeChannel]: [...(prev[activeChannel] ?? []), msg] }));
    setText("");
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
  }

  function switchChannel(id: string) {
    Haptics.selectionAsync();
    setActiveChannel(id);
  }

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
    >
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <HamburgerButton />
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: colors.foreground }]}>Discussions</Text>
          <Text style={[styles.channelSub, { color: colors.mutedForeground }]}>
            #{channel.name} · {channel.description}
          </Text>
        </View>
        <View style={[styles.channelDot, { backgroundColor: channel.color }]} />
      </View>

      {/* Channel tabs */}
      <View style={[styles.channelBarWrap, { borderBottomColor: colors.border }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.channelBar}
        >
          {CHANNELS.map((c) => {
            const active = activeChannel === c.id;
            return (
              <TouchableOpacity
                key={c.id}
                style={[
                  styles.channelChip,
                  {
                    backgroundColor: active ? c.color + "22" : colors.card,
                    borderColor:     active ? c.color : colors.border,
                    borderWidth:     active ? 1.5 : 1,
                  },
                ]}
                onPress={() => switchChannel(c.id)}
                activeOpacity={0.75}
              >
                <Feather name={c.icon} size={12} color={active ? c.color : colors.mutedForeground} />
                <Text style={[
                  styles.channelChipText,
                  { color: active ? c.color : colors.mutedForeground,
                    fontFamily: active ? "Inter_600SemiBold" : "Inter_400Regular" },
                ]}>
                  #{c.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Messages */}
      <FlatList
        ref={listRef}
        data={threadMessages}
        keyExtractor={(m) => m.id}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 }}
        showsVerticalScrollIndicator={false}
        onLayout={() => listRef.current?.scrollToEnd({ animated: false })}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="message-circle" size={32} color={colors.mutedForeground} style={{ opacity: 0.4 }} />
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              No messages yet. Start the conversation!
            </Text>
          </View>
        }
        renderItem={({ item, index }) => {
          const prev = threadMessages[index - 1];
          const sameAuthor = prev && prev.authorName === item.authorName;
          return (
            <View style={[styles.msgWrap, item.isOwn && styles.msgWrapOwn, sameAuthor && { marginTop: 2 }]}>
              {/* Avatar — shown only for first in run */}
              {!item.isOwn && (
                <View style={styles.avatarCol}>
                  {!sameAuthor ? (
                    <View style={[styles.avatar, { backgroundColor: item.authorColor }]}>
                      <Text style={styles.avatarText}>{item.authorInitials}</Text>
                    </View>
                  ) : (
                    <View style={styles.avatarSpacer} />
                  )}
                </View>
              )}

              <View style={[styles.msgBody, item.isOwn && styles.msgBodyOwn]}>
                {/* Name + time */}
                {!sameAuthor && !item.isOwn && (
                  <View style={styles.msgMeta}>
                    <Text style={[styles.msgAuthor, { color: item.authorColor }]}>{item.authorName}</Text>
                    <Text style={[styles.msgTime, { color: colors.mutedForeground }]}>{formatMsgTime(item.createdAt)}</Text>
                  </View>
                )}

                {/* Bubble */}
                <View
                  style={[
                    styles.bubble,
                    item.isOwn
                      ? { backgroundColor: colors.primary }
                      : { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
                  ]}
                >
                  <Text style={[
                    styles.bubbleText,
                    { color: item.isOwn ? "#FFFFFF" : colors.foreground },
                  ]}>
                    {item.text}
                  </Text>
                </View>

                {/* Time for own messages */}
                {item.isOwn && (
                  <Text style={[styles.ownTime, { color: colors.mutedForeground }]}>{formatMsgTime(item.createdAt)}</Text>
                )}
              </View>
            </View>
          );
        }}
      />

      {/* Input bar */}
      <View style={[
        styles.inputBar,
        { backgroundColor: colors.card, borderTopColor: colors.border, paddingBottom: bottomPad + 8 },
      ]}>
        <View style={[styles.inputWrap, { backgroundColor: colors.background, borderColor: colors.border }]}>
          <TextInput
            style={[styles.input, { color: colors.foreground }]}
            value={text}
            onChangeText={setText}
            placeholder={`Message #${channel.name}…`}
            placeholderTextColor={colors.mutedForeground}
            multiline
            returnKeyType="default"
          />
        </View>
        <TouchableOpacity
          style={[
            styles.sendBtn,
            { backgroundColor: text.trim() ? colors.primary : colors.muted },
          ]}
          onPress={sendMessage}
          disabled={!text.trim()}
        >
          <Feather name="send" size={16} color={text.trim() ? "#FFFFFF" : colors.mutedForeground} />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "center", gap: 12,
    paddingHorizontal: 20, paddingBottom: 12, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  title: { fontSize: 20, fontFamily: "Inter_700Bold" },
  channelSub: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 1 },
  channelDot: { width: 8, height: 8, borderRadius: 4 },
  channelBarWrap: { borderBottomWidth: StyleSheet.hairlineWidth },
  channelBar: { paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  channelChip: {
    flexDirection: "row", alignItems: "center", gap: 5,
    borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6,
  },
  channelChipText: { fontSize: 12 },
  empty: { alignItems: "center", paddingTop: 60, gap: 10 },
  emptyText: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  msgWrap: { flexDirection: "row", marginBottom: 10, alignItems: "flex-end" },
  msgWrapOwn: { justifyContent: "flex-end" },
  avatarCol: { width: 34, marginRight: 8, alignItems: "center" },
  avatar: { width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#FFF", fontSize: 11, fontFamily: "Inter_700Bold" },
  avatarSpacer: { width: 30 },
  msgBody: { maxWidth: "75%", gap: 2 },
  msgBodyOwn: { alignItems: "flex-end" },
  msgMeta: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 3, paddingLeft: 2 },
  msgAuthor: { fontSize: 12, fontFamily: "Inter_700Bold" },
  msgTime: { fontSize: 10, fontFamily: "Inter_400Regular" },
  bubble: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 9 },
  bubbleText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  ownTime: { fontSize: 10, fontFamily: "Inter_400Regular", marginTop: 2, paddingRight: 4 },
  inputBar: {
    flexDirection: "row", alignItems: "flex-end", gap: 10,
    paddingHorizontal: 16, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth,
  },
  inputWrap: {
    flex: 1, borderRadius: 22, borderWidth: 1,
    paddingHorizontal: 16, paddingVertical: 8, maxHeight: 120,
  },
  input: { fontSize: 14, fontFamily: "Inter_400Regular", maxHeight: 100 },
  sendBtn: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center" },
});
