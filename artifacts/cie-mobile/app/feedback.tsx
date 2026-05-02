import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useState } from "react";
import {
  Dimensions,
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
import { useUser } from "@/context/UserContext";
import { useColors } from "@/hooks/useColors";

/* ─── Types ─────────────────────────────────────────────── */
interface FeedbackForm {
  id: string;
  eventName: string;
  eventDate: string;
  eventColor: string;
  eventBg: string;
  deadline: string;
  responseCount: number;
  totalInvited: number;
  avgRating: number;
  status: "open" | "closed";
  submitted: boolean;
}

interface CategoryScore {
  label: string;
  icon: React.ComponentProps<typeof Feather>["name"];
  avg: number;
}

interface SingleResponse {
  id: string;
  rating: number;
  whatWorked: string;
  whatDidnt: string;
  suggestions: string;
  anonymous: boolean;
  name?: string;
  initials?: string;
  color?: string;
  date: string;
}

interface InsightData extends FeedbackForm {
  categories: CategoryScore[];
  workedTags: string[];
  didntTags: string[];
  responses: SingleResponse[];
}

/* ─── Sample Data ────────────────────────────────────────── */
const FORMS: FeedbackForm[] = [
  {
    id: "fb1",
    eventName: "Q2 Hackathon 2025",
    eventDate: "May 16",
    eventColor: "#1D4ED8",
    eventBg:    "#DBEAFE",
    deadline:   "May 20",
    responseCount: 18,
    totalInvited:  24,
    avgRating: 4.6,
    status: "open",
    submitted: false,
  },
  {
    id: "fb2",
    eventName: "UI/UX Design Workshop",
    eventDate: "May 9",
    eventColor: "#7C3AED",
    eventBg:    "#EDE9FE",
    deadline:   "May 14",
    responseCount: 12,
    totalInvited:  15,
    avgRating: 4.2,
    status: "open",
    submitted: false,
  },
  {
    id: "fb3",
    eventName: "Monthly All-Hands",
    eventDate: "May 5",
    eventColor: "#B45309",
    eventBg:    "#FEF3C7",
    deadline:   "Closed",
    responseCount: 8,
    totalInvited:  20,
    avgRating: 3.9,
    status: "closed",
    submitted: true,
  },
];

const INSIGHTS: InsightData[] = [
  {
    ...FORMS[0],
    categories: [
      { label: "Organisation",  icon: "clipboard",  avg: 4.7 },
      { label: "Content",       icon: "book-open",  avg: 4.8 },
      { label: "Experience",    icon: "zap",        avg: 4.5 },
      { label: "Value",         icon: "award",      avg: 4.4 },
    ],
    workedTags: ["Team collaboration", "Problem statements", "Mentorship", "Networking", "Exciting challenges"],
    didntTags:  ["Food / catering", "Judging criteria unclear", "Venue too small"],
    responses: [
      { id: "r1", rating: 5, whatWorked: "Loved the mentorship sessions and the open problem format.", whatDidnt: "Food could be better.", suggestions: "Add more overnight snacks.", anonymous: false, name: "Arjun Kapoor", initials: "AK", color: "#7C3AED", date: "2 days ago" },
      { id: "r2", rating: 5, whatWorked: "The networking was excellent. Met amazing people.", whatDidnt: "The judging rubric wasn't clear.", suggestions: "Publish judging criteria before the event.", anonymous: false, name: "Sneha Patel", initials: "SP", color: "#1D4ED8", date: "2 days ago" },
      { id: "r3", rating: 4, whatWorked: "Problem statements were well-designed and challenging.", whatDidnt: "Venue felt a bit cramped by day 2.", suggestions: "Book a larger space.", anonymous: true, date: "3 days ago" },
    ],
  },
  {
    ...FORMS[1],
    categories: [
      { label: "Organisation",  icon: "clipboard",  avg: 4.1 },
      { label: "Content",       icon: "book-open",  avg: 4.6 },
      { label: "Experience",    icon: "zap",        avg: 4.3 },
      { label: "Value",         icon: "award",      avg: 3.9 },
    ],
    workedTags: ["Hands-on activities", "Expert speaker", "Small group size", "Live Figma practice"],
    didntTags:  ["Too short — only 2 hrs", "More Q&A time needed", "Need recording"],
    responses: [
      { id: "r4", rating: 5, whatWorked: "The live Figma session was incredibly useful.", whatDidnt: "I wish it was longer.", suggestions: "Make it a full-day workshop.", anonymous: false, name: "Jordan Lee", initials: "JL", color: "#22C55E", date: "4 days ago" },
      { id: "r5", rating: 4, whatWorked: "Speaker was fantastic, very practical advice.", whatDidnt: "Not enough time for Q&A.", suggestions: "Allocate dedicated Q&A slots.", anonymous: true, date: "4 days ago" },
    ],
  },
  {
    ...FORMS[2],
    categories: [
      { label: "Organisation",  icon: "clipboard",  avg: 4.0 },
      { label: "Content",       icon: "book-open",  avg: 3.8 },
      { label: "Experience",    icon: "zap",        avg: 3.7 },
      { label: "Value",         icon: "award",      avg: 4.1 },
    ],
    workedTags: ["Agenda was clear", "Finance update", "Good attendance"],
    didntTags:  ["Ran 20 min overtime", "Low energy mid-session", "Slides too text-heavy"],
    responses: [
      { id: "r6", rating: 4, whatWorked: "Finance update was transparent and helpful.", whatDidnt: "Meeting ran over by 20 minutes.", suggestions: "Stick to the agenda strictly.", anonymous: false, name: "Casey Wong", initials: "CW", color: "#E11D48", date: "1 week ago" },
      { id: "r7", rating: 3, whatWorked: "Good to see everyone together.", whatDidnt: "The slides had too much text.", suggestions: "Use more visuals.", anonymous: true, date: "1 week ago" },
    ],
  },
];

const CATEGORIES = ["Organisation", "Content", "Experience", "Value"] as const;

/* ─── Star Rating ─────────────────────────────────────────── */
function StarRating({
  value, onChange, size = 28,
}: { value: number; onChange?: (n: number) => void; size?: number }) {
  return (
    <View style={{ flexDirection: "row", gap: 4 }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <TouchableOpacity
          key={n}
          onPress={() => { if (onChange) { Haptics.selectionAsync(); onChange(n); } }}
          disabled={!onChange}
          activeOpacity={onChange ? 0.7 : 1}
        >
          <Feather
            name="star"
            size={size}
            color={n <= value ? "#F59E0B" : "#E7E5E4"}
          />
        </TouchableOpacity>
      ))}
    </View>
  );
}

/* ─── Rating Bar ──────────────────────────────────────────── */
function RatingBar({ label, icon, avg, color }: CategoryScore & { color: string }) {
  const colors = useColors();
  const pct = (avg / 5) * 100;
  return (
    <View style={barStyles.row}>
      <View style={barStyles.left}>
        <Feather name={icon} size={13} color={colors.mutedForeground} />
        <Text style={[barStyles.label, { color: colors.mutedForeground }]}>{label}</Text>
      </View>
      <View style={barStyles.barWrap}>
        <View style={[barStyles.barBg, { backgroundColor: colors.muted }]}>
          <View style={[barStyles.barFill, { width: `${pct}%` as any, backgroundColor: color }]} />
        </View>
        <Text style={[barStyles.score, { color: colors.foreground }]}>{avg.toFixed(1)}</Text>
      </View>
    </View>
  );
}
const barStyles = StyleSheet.create({
  row:    { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 10 },
  left:   { flexDirection: "row", alignItems: "center", gap: 5, width: 100 },
  label:  { fontSize: 12, fontFamily: "Inter_400Regular" },
  barWrap:{ flex: 1, flexDirection: "row", alignItems: "center", gap: 8 },
  barBg:  { flex: 1, height: 8, borderRadius: 4, overflow: "hidden" },
  barFill:{ height: "100%", borderRadius: 4 },
  score:  { fontSize: 12, fontFamily: "Inter_700Bold", width: 26, textAlign: "right" },
});

/* ─── Feedback Form Modal ─────────────────────────────────── */
function FeedbackFormModal({
  form,
  visible,
  onClose,
  onSubmit,
}: {
  form: FeedbackForm | null;
  visible: boolean;
  onClose: () => void;
  onSubmit: (id: string) => void;
}) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState(0);
  const [overall, setOverall] = useState(0);
  const [cats, setCats] = useState<Record<string, number>>({
    Organisation: 0, Content: 0, Experience: 0, Value: 0,
  });
  const [worked, setWorked]       = useState("");
  const [didnt, setDidnt]         = useState("");
  const [suggest, setSuggest]     = useState("");
  const [anonymous, setAnonymous] = useState(false);

  if (!form) return null;

  const canNext0 = overall > 0;
  const canNext1 = Object.values(cats).every((v) => v > 0);
  const canSubmit = canNext0 && canNext1;

  function handleSubmit() {
    if (!canSubmit) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onSubmit(form.id);
    setStep(3); // thank you
  }

  function reset() {
    setStep(0); setOverall(0);
    setCats({ Organisation: 0, Content: 0, Experience: 0, Value: 0 });
    setWorked(""); setDidnt(""); setSuggest(""); setAnonymous(false);
    onClose();
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={reset}>
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === "ios" ? "padding" : undefined}>

        {/* Header */}
        <View style={[fStyles.header, { borderBottomColor: colors.border, paddingTop: Platform.OS === "web" ? 20 : insets.top + 8 }]}>
          {step < 3 ? (
            <>
              <TouchableOpacity onPress={reset}>
                <Feather name="x" size={22} color={colors.mutedForeground} />
              </TouchableOpacity>
              <View style={fStyles.steps}>
                {[0, 1, 2].map((s) => (
                  <View key={s} style={[fStyles.stepDot, {
                    backgroundColor: s === step ? colors.primary : s < step ? colors.primary + "66" : colors.border,
                    width: s === step ? 20 : 8,
                  }]} />
                ))}
              </View>
              <Text style={[fStyles.stepLabel, { color: colors.mutedForeground }]}>{step + 1}/3</Text>
            </>
          ) : (
            <View style={{ flex: 1 }} />
          )}
        </View>

        {/* Event badge */}
        <View style={[fStyles.eventBadge, { backgroundColor: form.eventBg }]}>
          <Feather name="calendar" size={12} color={form.eventColor} />
          <Text style={[fStyles.eventBadgeText, { color: form.eventColor }]}>{form.eventName} · {form.eventDate}</Text>
        </View>

        <ScrollView contentContainerStyle={{ padding: 24, paddingBottom: 120, gap: 24 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">

          {/* Step 0: Overall rating */}
          {step === 0 && (
            <View style={fStyles.stepSection}>
              <Text style={[fStyles.stepTitle, { color: colors.foreground }]}>Overall, how was it?</Text>
              <Text style={[fStyles.stepSub, { color: colors.mutedForeground }]}>Tap a star to rate your overall experience</Text>
              <View style={fStyles.bigStars}>
                <StarRating value={overall} onChange={setOverall} size={48} />
              </View>
              {overall > 0 && (
                <Text style={[fStyles.ratingLabel, { color: colors.primary }]}>
                  {["", "Needs work", "Below expectations", "Good", "Great!", "Outstanding! 🎉"][overall]}
                </Text>
              )}
            </View>
          )}

          {/* Step 1: Category ratings */}
          {step === 1 && (
            <View style={fStyles.stepSection}>
              <Text style={[fStyles.stepTitle, { color: colors.foreground }]}>Rate specific aspects</Text>
              <Text style={[fStyles.stepSub, { color: colors.mutedForeground }]}>Help us understand what to improve</Text>
              {CATEGORIES.map((cat) => (
                <View key={cat} style={[fStyles.catRow, { borderBottomColor: colors.border }]}>
                  <Text style={[fStyles.catLabel, { color: colors.foreground }]}>{cat}</Text>
                  <StarRating value={cats[cat]} onChange={(v) => setCats((p) => ({ ...p, [cat]: v }))} size={26} />
                </View>
              ))}
            </View>
          )}

          {/* Step 2: Open text */}
          {step === 2 && (
            <View style={fStyles.stepSection}>
              <Text style={[fStyles.stepTitle, { color: colors.foreground }]}>Tell us more</Text>
              <Text style={[fStyles.stepSub, { color: colors.mutedForeground }]}>Your words help us improve every event</Text>

              {[
                { label: "What went well?",        val: worked,  set: setWorked,  icon: "thumbs-up"   as const, color: "#15803D" },
                { label: "What could be better?",  val: didnt,   set: setDidnt,   icon: "thumbs-down" as const, color: "#DC2626" },
                { label: "Any suggestions?",       val: suggest, set: setSuggest, icon: "lightbulb"   as const, color: "#B45309" },
              ].map((q) => (
                <View key={q.label} style={fStyles.textField}>
                  <View style={fStyles.textFieldHeader}>
                    <View style={[fStyles.qIconWrap, { backgroundColor: q.color + "22" }]}>
                      <Feather name={q.icon} size={14} color={q.color} />
                    </View>
                    <Text style={[fStyles.textFieldLabel, { color: colors.foreground }]}>{q.label}</Text>
                  </View>
                  <TextInput
                    style={[fStyles.textInput, { backgroundColor: colors.card, borderColor: colors.border, color: colors.foreground }]}
                    placeholder="Share your thoughts…"
                    placeholderTextColor={colors.mutedForeground}
                    value={q.val}
                    onChangeText={q.set}
                    multiline
                    numberOfLines={3}
                    textAlignVertical="top"
                  />
                </View>
              ))}

              {/* Anonymous toggle */}
              <TouchableOpacity
                style={[fStyles.anonRow, { backgroundColor: colors.card, borderColor: colors.border }]}
                onPress={() => { Haptics.selectionAsync(); setAnonymous((a) => !a); }}
                activeOpacity={0.85}
              >
                <View style={[fStyles.anonIcon, { backgroundColor: anonymous ? colors.primary + "22" : colors.muted }]}>
                  <Feather name={anonymous ? "eye-off" : "eye"} size={15} color={anonymous ? colors.primary : colors.mutedForeground} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[fStyles.anonLabel, { color: colors.foreground }]}>Submit anonymously</Text>
                  <Text style={[fStyles.anonSub, { color: colors.mutedForeground }]}>Your name won't appear in the results</Text>
                </View>
                <View style={[fStyles.toggle, { backgroundColor: anonymous ? colors.primary : colors.muted }]}>
                  <View style={[fStyles.toggleKnob, { alignSelf: anonymous ? "flex-end" : "flex-start" }]} />
                </View>
              </TouchableOpacity>
            </View>
          )}

          {/* Step 3: Thank you */}
          {step === 3 && (
            <View style={fStyles.thankYou}>
              <View style={[fStyles.thankYouIcon, { backgroundColor: "#DCFCE7" }]}>
                <Feather name="check-circle" size={48} color="#15803D" />
              </View>
              <Text style={[fStyles.thankYouTitle, { color: colors.foreground }]}>Thank you! 🎉</Text>
              <Text style={[fStyles.thankYouSub, { color: colors.mutedForeground }]}>
                Your feedback for {form.eventName} has been submitted.{"\n"}It helps us make every event better.
              </Text>
              <TouchableOpacity
                style={[fStyles.doneBtn, { backgroundColor: colors.primary }]}
                onPress={reset}
              >
                <Text style={fStyles.doneBtnText}>Done</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>

        {/* Navigation footer */}
        {step < 3 && (
          <View style={[fStyles.footer, { paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 12, borderTopColor: colors.border, backgroundColor: colors.background }]}>
            {step > 0 ? (
              <TouchableOpacity
                style={[fStyles.navBtn, fStyles.navBtnSecondary, { backgroundColor: colors.muted }]}
                onPress={() => { Haptics.selectionAsync(); setStep((s) => s - 1); }}
              >
                <Feather name="arrow-left" size={16} color={colors.foreground} />
                <Text style={[fStyles.navBtnSecText, { color: colors.foreground }]}>Back</Text>
              </TouchableOpacity>
            ) : <View style={{ flex: 1 }} />}

            {step < 2 ? (
              <TouchableOpacity
                style={[fStyles.navBtn, { backgroundColor: (step === 0 ? canNext0 : canNext1) ? colors.primary : colors.muted, flex: 2 }]}
                onPress={() => { if (step === 0 ? canNext0 : canNext1) { Haptics.selectionAsync(); setStep((s) => s + 1); } }}
                disabled={step === 0 ? !canNext0 : !canNext1}
              >
                <Text style={[fStyles.navBtnText, { color: (step === 0 ? canNext0 : canNext1) ? "#FFF" : colors.mutedForeground }]}>
                  Next
                </Text>
                <Feather name="arrow-right" size={16} color={(step === 0 ? canNext0 : canNext1) ? "#FFF" : colors.mutedForeground} />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[fStyles.navBtn, { backgroundColor: canSubmit ? "#15803D" : colors.muted, flex: 2 }]}
                onPress={handleSubmit}
                disabled={!canSubmit}
              >
                <Feather name="send" size={16} color={canSubmit ? "#FFF" : colors.mutedForeground} />
                <Text style={[fStyles.navBtnText, { color: canSubmit ? "#FFF" : colors.mutedForeground }]}>Submit Feedback</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </KeyboardAvoidingView>
    </Modal>
  );
}

const fStyles = StyleSheet.create({
  header:      { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingBottom: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  steps:       { flexDirection: "row", gap: 5, alignItems: "center" },
  stepDot:     { height: 8, borderRadius: 4 },
  stepLabel:   { fontSize: 13, fontFamily: "Inter_500Medium", width: 24, textAlign: "right" },
  eventBadge:  { flexDirection: "row", alignItems: "center", gap: 6, marginHorizontal: 24, marginTop: 16, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 7, alignSelf: "flex-start" },
  eventBadgeText:{ fontSize: 12, fontFamily: "Inter_600SemiBold" },
  stepSection: { gap: 16 },
  stepTitle:   { fontSize: 22, fontFamily: "Inter_700Bold", lineHeight: 30 },
  stepSub:     { fontSize: 14, fontFamily: "Inter_400Regular", marginTop: -8 },
  bigStars:    { alignItems: "center", paddingVertical: 20 },
  ratingLabel: { textAlign: "center", fontSize: 18, fontFamily: "Inter_700Bold" },
  catRow:      { paddingVertical: 16, borderBottomWidth: StyleSheet.hairlineWidth, gap: 10 },
  catLabel:    { fontSize: 15, fontFamily: "Inter_600SemiBold", marginBottom: 8 },
  textField:   { gap: 10 },
  textFieldHeader:{ flexDirection: "row", alignItems: "center", gap: 10 },
  qIconWrap:   { width: 28, height: 28, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  textFieldLabel:{ fontSize: 15, fontFamily: "Inter_600SemiBold" },
  textInput:   { borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, fontFamily: "Inter_400Regular", minHeight: 80 },
  anonRow:     { flexDirection: "row", alignItems: "center", gap: 14, borderRadius: 16, borderWidth: 1, padding: 14 },
  anonIcon:    { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  anonLabel:   { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  anonSub:     { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  toggle:      { width: 44, height: 26, borderRadius: 13, padding: 3, justifyContent: "center" },
  toggleKnob:  { width: 20, height: 20, borderRadius: 10, backgroundColor: "#FFF" },
  footer:      { position: "absolute", bottom: 0, left: 0, right: 0, flexDirection: "row", gap: 10, paddingHorizontal: 20, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth },
  navBtn:      { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 16, paddingVertical: 15, flex: 1 },
  navBtnSecondary: {},
  navBtnSecText:{ fontSize: 15, fontFamily: "Inter_600SemiBold" },
  navBtnText:  { fontSize: 15, fontFamily: "Inter_700Bold" },
  thankYou:    { alignItems: "center", gap: 16, paddingTop: 40 },
  thankYouIcon:{ width: 96, height: 96, borderRadius: 48, alignItems: "center", justifyContent: "center" },
  thankYouTitle:{ fontSize: 26, fontFamily: "Inter_700Bold" },
  thankYouSub: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 22 },
  doneBtn:     { borderRadius: 16, paddingVertical: 16, paddingHorizontal: 48, marginTop: 8 },
  doneBtnText: { color: "#FFF", fontSize: 16, fontFamily: "Inter_700Bold" },
});

/* ─── Insight Card ────────────────────────────────────────── */
function InsightCard({ data }: { data: InsightData }) {
  const colors = useColors();
  const [expanded, setExpanded] = useState(false);
  const [showResponses, setShowResponses] = useState(false);
  const rate = Math.round((data.responseCount / data.totalInvited) * 100);

  return (
    <View style={[iStyles.card, { backgroundColor: colors.card, borderColor: expanded ? data.eventColor : colors.border, borderWidth: expanded ? 1.5 : 1 }]}>
      {/* Card header */}
      <TouchableOpacity style={iStyles.cardTop} onPress={() => { Haptics.selectionAsync(); setExpanded((e) => !e); }} activeOpacity={0.87}>
        <View style={[iStyles.eventPill, { backgroundColor: data.eventBg }]}>
          <Feather name="calendar" size={10} color={data.eventColor} />
          <Text style={[iStyles.eventPillText, { color: data.eventColor }]} numberOfLines={1}>{data.eventName}</Text>
        </View>
        <Feather name={expanded ? "chevron-up" : "chevron-down"} size={16} color={colors.mutedForeground} />
      </TouchableOpacity>

      {/* Summary stats */}
      <View style={iStyles.statsRow}>
        <View style={iStyles.stat}>
          <StarRating value={Math.round(data.avgRating)} size={14} />
          <Text style={[iStyles.statMain, { color: data.eventColor }]}>{data.avgRating.toFixed(1)}</Text>
          <Text style={[iStyles.statSub, { color: colors.mutedForeground }]}>avg rating</Text>
        </View>
        <View style={[iStyles.statDivider, { backgroundColor: colors.border }]} />
        <View style={iStyles.stat}>
          <Text style={[iStyles.statMain, { color: colors.foreground }]}>{data.responseCount}</Text>
          <Text style={[iStyles.statSub, { color: colors.mutedForeground }]}>responses</Text>
        </View>
        <View style={[iStyles.statDivider, { backgroundColor: colors.border }]} />
        <View style={iStyles.stat}>
          <Text style={[iStyles.statMain, { color: rate >= 70 ? "#15803D" : rate >= 50 ? "#B45309" : "#DC2626" }]}>{rate}%</Text>
          <Text style={[iStyles.statSub, { color: colors.mutedForeground }]}>response rate</Text>
        </View>
      </View>

      {expanded && (
        <View style={[iStyles.expandedBody, { borderTopColor: colors.border }]}>
          {/* Category breakdown */}
          <Text style={[iStyles.sectionLabel, { color: colors.mutedForeground }]}>CATEGORY BREAKDOWN</Text>
          {data.categories.map((cat) => (
            <RatingBar key={cat.label} {...cat} color={data.eventColor} />
          ))}

          {/* What worked */}
          <Text style={[iStyles.sectionLabel, { color: colors.mutedForeground, marginTop: 6 }]}>✅ WHAT WORKED</Text>
          <View style={iStyles.tagsRow}>
            {data.workedTags.map((t) => (
              <View key={t} style={[iStyles.tag, { backgroundColor: "#DCFCE7" }]}>
                <Text style={[iStyles.tagText, { color: "#15803D" }]}>{t}</Text>
              </View>
            ))}
          </View>

          {/* What didn't */}
          <Text style={[iStyles.sectionLabel, { color: colors.mutedForeground, marginTop: 6 }]}>⚠️ WHAT DIDN'T</Text>
          <View style={iStyles.tagsRow}>
            {data.didntTags.map((t) => (
              <View key={t} style={[iStyles.tag, { backgroundColor: "#FEE2E2" }]}>
                <Text style={[iStyles.tagText, { color: "#DC2626" }]}>{t}</Text>
              </View>
            ))}
          </View>

          {/* Individual responses toggle */}
          <TouchableOpacity
            style={[iStyles.responsesToggle, { backgroundColor: colors.muted }]}
            onPress={() => { Haptics.selectionAsync(); setShowResponses((s) => !s); }}
          >
            <Feather name="message-square" size={13} color={colors.mutedForeground} />
            <Text style={[iStyles.responsesToggleText, { color: colors.mutedForeground }]}>
              {showResponses ? "Hide" : "View"} individual responses ({data.responses.length})
            </Text>
            <Feather name={showResponses ? "chevron-up" : "chevron-down"} size={13} color={colors.mutedForeground} />
          </TouchableOpacity>

          {showResponses && data.responses.map((r) => (
            <View key={r.id} style={[iStyles.response, { backgroundColor: colors.background, borderColor: colors.border }]}>
              <View style={iStyles.responseTop}>
                <View style={iStyles.responseLeft}>
                  {r.anonymous ? (
                    <View style={[iStyles.responseAvatar, { backgroundColor: colors.muted }]}>
                      <Feather name="eye-off" size={13} color={colors.mutedForeground} />
                    </View>
                  ) : (
                    <View style={[iStyles.responseAvatar, { backgroundColor: r.color }]}>
                      <Text style={iStyles.responseInitials}>{r.initials}</Text>
                    </View>
                  )}
                  <View>
                    <Text style={[iStyles.responseName, { color: colors.foreground }]}>
                      {r.anonymous ? "Anonymous" : r.name}
                    </Text>
                    <Text style={[iStyles.responseDate, { color: colors.mutedForeground }]}>{r.date}</Text>
                  </View>
                </View>
                <StarRating value={r.rating} size={12} />
              </View>
              {r.whatWorked ? <Text style={[iStyles.responseText, { color: colors.foreground }]}>👍 {r.whatWorked}</Text> : null}
              {r.whatDidnt  ? <Text style={[iStyles.responseText, { color: colors.foreground }]}>⚠️ {r.whatDidnt}</Text>  : null}
              {r.suggestions? <Text style={[iStyles.responseText, { color: colors.foreground }]}>💡 {r.suggestions}</Text> : null}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const iStyles = StyleSheet.create({
  card:         { borderRadius: 18, marginBottom: 14, overflow: "hidden" },
  cardTop:      { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16, paddingBottom: 10 },
  eventPill:    { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  eventPillText:{ fontSize: 12, fontFamily: "Inter_600SemiBold" },
  statsRow:     { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingBottom: 14, gap: 0 },
  stat:         { flex: 1, alignItems: "center", gap: 3 },
  statMain:     { fontSize: 22, fontFamily: "Inter_700Bold" },
  statSub:      { fontSize: 10, fontFamily: "Inter_400Regular" },
  statDivider:  { width: 1, height: 40, marginHorizontal: 4 },
  expandedBody: { borderTopWidth: StyleSheet.hairlineWidth, padding: 16, gap: 10 },
  sectionLabel: { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8, marginBottom: 4 },
  tagsRow:      { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  tag:          { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5 },
  tagText:      { fontSize: 12, fontFamily: "Inter_500Medium" },
  responsesToggle:{ flexDirection: "row", alignItems: "center", gap: 7, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, marginTop: 4 },
  responsesToggleText: { flex: 1, fontSize: 12, fontFamily: "Inter_500Medium" },
  response:     { borderRadius: 12, borderWidth: 1, padding: 12, marginTop: 8, gap: 8 },
  responseTop:  { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  responseLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  responseAvatar: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  responseInitials:{ color: "#FFF", fontSize: 11, fontFamily: "Inter_700Bold" },
  responseName: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  responseDate: { fontSize: 10, fontFamily: "Inter_400Regular" },
  responseText: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 19 },
});

/* ─── Main Screen ─────────────────────────────────────────── */
export default function FeedbackScreen() {
  const colors  = useColors();
  const insets  = useSafeAreaInsets();
  const topPad  = Platform.OS === "web" ? 67 : insets.top;
  const botPad  = Platform.OS === "web" ? 34 : insets.bottom;
  const { isAdmin, isLead } = useUser();
  const canManage = isAdmin || isLead;

  const [tab, setTab]               = useState<"forms" | "insights">(canManage ? "insights" : "forms");
  const [forms, setForms]           = useState<FeedbackForm[]>(FORMS);
  const [activeForm, setActiveForm] = useState<FeedbackForm | null>(null);
  const [showForm, setShowForm]     = useState(false);

  const openForms   = forms.filter((f) => f.status === "open" && !f.submitted);
  const doneForms   = forms.filter((f) => f.submitted || f.status === "closed");

  const totalResponses = INSIGHTS.reduce((s, i) => s + i.responseCount, 0);
  const avgOverall     = (INSIGHTS.reduce((s, i) => s + i.avgRating, 0) / INSIGHTS.length).toFixed(1);
  const avgRate        = Math.round(INSIGHTS.reduce((s, i) => s + (i.responseCount / i.totalInvited) * 100, 0) / INSIGHTS.length);

  function handleSubmit(id: string) {
    setForms((prev) => prev.map((f) => f.id === id ? { ...f, submitted: true } : f));
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <View style={styles.headerLeft}>
          <HamburgerButton />
          <View>
            <Text style={[styles.title, { color: colors.foreground }]}>Feedback</Text>
            <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
              {openForms.length} form{openForms.length !== 1 ? "s" : ""} pending
            </Text>
          </View>
        </View>
      </View>

      {/* Tab bar */}
      <View style={[styles.tabBar, { backgroundColor: colors.muted }]}>
        {(["forms", "insights"] as const).map((t) => (
          <TouchableOpacity
            key={t}
            style={[styles.tab, tab === t && { backgroundColor: colors.card }]}
            onPress={() => { Haptics.selectionAsync(); setTab(t); }}
          >
            <Feather
              name={t === "forms" ? "edit-3" : "bar-chart-2"}
              size={14}
              color={tab === t ? colors.primary : colors.mutedForeground}
            />
            <Text style={[styles.tabText, { color: tab === t ? colors.primary : colors.mutedForeground }]}>
              {t === "forms" ? "My Forms" : "Insights"}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === "forms" ? (
        /* ══════════ FORMS TAB ══════════ */
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: botPad + 32, gap: 20 }} showsVerticalScrollIndicator={false}>

          {/* Pending forms */}
          {openForms.length > 0 && (
            <View style={{ gap: 12 }}>
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>⏳ Pending</Text>
              {openForms.map((form) => (
                <View key={form.id} style={[styles.formCard, { backgroundColor: colors.card, borderColor: form.eventColor, borderWidth: 1.5 }]}>
                  <View style={[styles.formEventBadge, { backgroundColor: form.eventBg }]}>
                    <Feather name="calendar" size={10} color={form.eventColor} />
                    <Text style={[styles.formEventText, { color: form.eventColor }]}>{form.eventDate}</Text>
                  </View>
                  <Text style={[styles.formTitle, { color: colors.foreground }]}>{form.eventName}</Text>
                  <View style={styles.formMeta}>
                    <View style={styles.formMetaItem}>
                      <Feather name="users" size={12} color={colors.mutedForeground} />
                      <Text style={[styles.formMetaText, { color: colors.mutedForeground }]}>{form.responseCount} of {form.totalInvited} responded</Text>
                    </View>
                    <View style={styles.formMetaItem}>
                      <Feather name="clock" size={12} color={colors.mutedForeground} />
                      <Text style={[styles.formMetaText, { color: colors.mutedForeground }]}>Due {form.deadline}</Text>
                    </View>
                  </View>
                  <TouchableOpacity
                    style={[styles.feedbackBtn, { backgroundColor: form.eventColor }]}
                    onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); setActiveForm(form); setShowForm(true); }}
                  >
                    <Feather name="edit-3" size={15} color="#FFF" />
                    <Text style={styles.feedbackBtnText}>Give Feedback</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}

          {/* Completed forms */}
          {doneForms.length > 0 && (
            <View style={{ gap: 12 }}>
              <Text style={[styles.sectionTitle, { color: colors.foreground }]}>✅ Submitted</Text>
              {doneForms.map((form) => (
                <View key={form.id} style={[styles.formCard, styles.formCardDone, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
                    <View style={[styles.formEventBadge, { backgroundColor: form.eventBg }]}>
                      <Feather name="calendar" size={10} color={form.eventColor} />
                      <Text style={[styles.formEventText, { color: form.eventColor }]}>{form.eventDate}</Text>
                    </View>
                    <View style={[styles.submittedBadge, { backgroundColor: "#DCFCE7" }]}>
                      <Feather name="check" size={10} color="#15803D" />
                      <Text style={[styles.submittedText, { color: "#15803D" }]}>Submitted</Text>
                    </View>
                  </View>
                  <Text style={[styles.formTitle, { color: colors.mutedForeground }]}>{form.eventName}</Text>
                  <StarRating value={Math.round(form.avgRating)} size={14} />
                </View>
              ))}
            </View>
          )}

          {openForms.length === 0 && doneForms.length === 0 && (
            <View style={styles.empty}>
              <Feather name="inbox" size={40} color={colors.mutedForeground} style={{ opacity: 0.3 }} />
              <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No feedback forms yet</Text>
              <Text style={[styles.emptyDesc, { color: colors.mutedForeground }]}>Forms appear here after events you attend</Text>
            </View>
          )}
        </ScrollView>
      ) : (
        /* ══════════ INSIGHTS TAB ══════════ */
        <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: botPad + 32 }} showsVerticalScrollIndicator={false}>

          {/* Overview cards */}
          <View style={styles.overviewRow}>
            {[
              { label: "Avg Rating",  value: avgOverall,              icon: "star"       as const, color: "#F59E0B", bg: "#FEF3C7" },
              { label: "Responses",   value: String(totalResponses),  icon: "message-square" as const, color: "#7C3AED", bg: "#EDE9FE" },
              { label: "Response Rate",value: `${avgRate}%`,          icon: "percent"    as const, color: "#15803D", bg: "#DCFCE7" },
            ].map((item) => (
              <View key={item.label} style={[styles.overviewCard, { backgroundColor: item.bg }]}>
                <View style={[styles.overviewIconWrap, { backgroundColor: item.color + "22" }]}>
                  <Feather name={item.icon} size={16} color={item.color} />
                </View>
                <Text style={[styles.overviewValue, { color: item.color }]}>{item.value}</Text>
                <Text style={[styles.overviewLabel, { color: item.color + "AA" }]}>{item.label}</Text>
              </View>
            ))}
          </View>

          {/* Per-event insight cards */}
          <Text style={[styles.sectionTitle, { color: colors.foreground, marginBottom: 12, marginTop: 4 }]}>
            Event Breakdown
          </Text>
          {INSIGHTS.map((insight) => (
            <InsightCard key={insight.id} data={insight} />
          ))}
        </ScrollView>
      )}

      {/* Feedback form modal */}
      <FeedbackFormModal
        form={activeForm}
        visible={showForm}
        onClose={() => setShowForm(false)}
        onSubmit={handleSubmit}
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
  headerLeft:  { flexDirection: "row", alignItems: "center", gap: 12 },
  title:       { fontSize: 22, fontFamily: "Inter_700Bold" },
  subtitle:    { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 1 },

  tabBar: { flexDirection: "row", margin: 16, borderRadius: 14, padding: 4, gap: 4 },
  tab:    { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 10, paddingVertical: 10 },
  tabText:{ fontSize: 13, fontFamily: "Inter_600SemiBold" },

  sectionTitle: { fontSize: 15, fontFamily: "Inter_700Bold" },

  formCard: { borderRadius: 18, padding: 16, gap: 10 },
  formCardDone: { opacity: 0.85 },
  formEventBadge: { flexDirection: "row", alignItems: "center", gap: 5, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4, alignSelf: "flex-start" },
  formEventText:  { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  formTitle:      { fontSize: 17, fontFamily: "Inter_700Bold" },
  formMeta:       { flexDirection: "row", gap: 16 },
  formMetaItem:   { flexDirection: "row", alignItems: "center", gap: 5 },
  formMetaText:   { fontSize: 11, fontFamily: "Inter_400Regular" },
  feedbackBtn:    { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 14, paddingVertical: 13 },
  feedbackBtnText:{ color: "#FFF", fontSize: 14, fontFamily: "Inter_700Bold" },
  submittedBadge: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 20, paddingHorizontal: 8, paddingVertical: 4 },
  submittedText:  { fontSize: 10, fontFamily: "Inter_600SemiBold" },

  overviewRow:  { flexDirection: "row", gap: 10, marginBottom: 20 },
  overviewCard: { flex: 1, borderRadius: 16, padding: 12, alignItems: "center", gap: 4 },
  overviewIconWrap: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center", marginBottom: 2 },
  overviewValue:{ fontSize: 22, fontFamily: "Inter_700Bold" },
  overviewLabel:{ fontSize: 10, fontFamily: "Inter_500Medium", textAlign: "center" },

  empty:      { alignItems: "center", paddingTop: 80, gap: 10 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_600SemiBold" },
  emptyDesc:  { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
});
