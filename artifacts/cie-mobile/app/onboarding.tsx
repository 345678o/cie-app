import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Dimensions,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const { width } = Dimensions.get("window");
const ONBOARDED_KEY = "@cie_onboarded";

const C = {
  bg:       "#FAF8F3",
  orange:   "#F97316",
  orangeL:  "#FDBA74",
  yellow:   "#FCD34D",
  purple:   "#7C3AED",
  green:    "#22C55E",
  coral:    "#FB923C",
  skin:     "#FBBF8F",
  dark:     "#111827",
  card:     "#FFFFFF",
  grey:     "#E5E7EB",
  muted:    "#9CA3AF",
};

const BORDER = 2.5;

/* ─────────── Grid background ─────────── */
function Grid() {
  const SIZE = 26;
  const cols = Math.ceil(width / SIZE) + 1;
  const rows = 14;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {Array.from({ length: rows }).map((_, r) => (
        <View key={r} style={{ flexDirection: "row" }}>
          {Array.from({ length: cols }).map((_, c) => (
            <View
              key={c}
              style={{ width: SIZE, height: SIZE, borderRightWidth: 1, borderBottomWidth: 1, borderColor: "rgba(0,0,0,0.055)" }}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

/* ─────────── Decorative star ─────────── */
function Star({ size = 16, color = C.yellow, style }: { size?: number; color?: string; style?: object }) {
  return (
    <View style={[{ width: size, height: size, alignItems: "center", justifyContent: "center" }, style]}>
      <View style={{ width: size, height: BORDER, backgroundColor: color, borderRadius: 2, position: "absolute" }} />
      <View style={{ width: BORDER, height: size, backgroundColor: color, borderRadius: 2, position: "absolute" }} />
      <View style={{ width: size * 0.72, height: BORDER, backgroundColor: color, borderRadius: 2, position: "absolute", transform: [{ rotate: "45deg" }] }} />
      <View style={{ width: size * 0.72, height: BORDER, backgroundColor: color, borderRadius: 2, position: "absolute", transform: [{ rotate: "-45deg" }] }} />
    </View>
  );
}

/* ─────────── Mini bar chart ─────────── */
function BarChart() {
  const bars = [
    { h: 20, color: C.grey },
    { h: 34, color: C.orange },
    { h: 26, color: C.grey },
    { h: 42, color: C.orange },
    { h: 30, color: C.grey },
  ];
  return (
    <View style={s.chartCard}>
      <View style={{ flexDirection: "row", gap: 3, marginBottom: 6 }}>
        <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: C.orange }} />
        <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: C.grey }} />
      </View>
      <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 5, height: 44 }}>
        {bars.map((b, i) => (
          <View key={i} style={{ width: 10, height: b.h, borderRadius: 4, backgroundColor: b.color }} />
        ))}
      </View>
    </View>
  );
}

/* ─────────── Task card badge ─────────── */
function TaskBadge() {
  return (
    <View style={s.taskCard}>
      <View style={[s.taskDot, { backgroundColor: C.orange }]} />
      <View style={{ flex: 1, gap: 5 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <View style={{ width: 64, height: 7, borderRadius: 4, backgroundColor: C.dark }} />
          <View style={{ width: 22, height: 14, borderRadius: 8, backgroundColor: C.yellow, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontSize: 8, fontFamily: "Inter_700Bold", color: C.dark }}>Hi</Text>
          </View>
        </View>
        <View style={{ width: 44, height: 5, borderRadius: 3, backgroundColor: C.grey }} />
      </View>
    </View>
  );
}

/* ─────────── Progress ring badge ─────────── */
function ProgressBadge() {
  return (
    <View style={s.progressCard}>
      <View style={s.ring}>
        <View style={[s.ringFill, { borderColor: C.orange }]} />
        <Text style={s.ringText}>75%</Text>
      </View>
      <View style={{ gap: 4, flex: 1 }}>
        <View style={{ width: 44, height: 6, borderRadius: 3, backgroundColor: C.dark }} />
        <View style={{ width: 32, height: 5, borderRadius: 3, backgroundColor: C.grey }} />
      </View>
    </View>
  );
}

/* ─────────── Main character ─────────── */
function Character({ y }: { y: Animated.Value }) {
  return (
    <Animated.View style={[s.character, { transform: [{ translateY: y }] }]}>
      {/* Platform / seat */}
      <View style={s.platform} />

      {/* Left arm */}
      <View style={[s.arm, s.armL]} />

      {/* Body */}
      <View style={s.body}>
        <View style={s.bodyAccent} />
        <View style={s.bodyLogo}>
          <View style={{ width: 22, height: 5, borderRadius: 3, backgroundColor: C.orange, marginBottom: 3 }} />
          <View style={{ width: 15, height: 5, borderRadius: 3, backgroundColor: "rgba(255,255,255,0.5)" }} />
        </View>
      </View>

      {/* Neck */}
      <View style={s.neck} />

      {/* Head */}
      <View style={s.head}>
        {/* Hair */}
        <View style={s.hair} />
        {/* Eye left */}
        <View style={[s.eye, { left: 11 }]} />
        {/* Eye right */}
        <View style={[s.eye, { right: 11 }]} />
        {/* Smile */}
        <View style={s.smile} />
      </View>

      {/* Right arm holding tablet */}
      <View style={[s.arm, s.armR]}>
        <View style={s.tablet}>
          <View style={{ width: "80%", height: 5, borderRadius: 3, backgroundColor: C.orange, marginBottom: 4 }} />
          <View style={{ width: "60%", height: 5, borderRadius: 3, backgroundColor: C.yellow, marginBottom: 4 }} />
          <View style={{ width: "90%", height: 5, borderRadius: 3, backgroundColor: C.grey }} />
        </View>
      </View>

      {/* Legs */}
      <View style={s.legsWrap}>
        <View style={[s.leg, { transform: [{ rotate: "-8deg" }] }]} />
        <View style={[s.leg, { transform: [{ rotate: "8deg" }] }]} />
      </View>

      {/* Shoes */}
      <View style={s.shoesWrap}>
        <View style={[s.shoe, { backgroundColor: C.green }]} />
        <View style={[s.shoe, { backgroundColor: C.orange }]} />
      </View>
    </Animated.View>
  );
}

/* ─────────── Illustration scene ─────────── */
function Scene() {
  const float1 = useRef(new Animated.Value(0)).current;
  const float2 = useRef(new Animated.Value(0)).current;
  const float3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const anim = (val: Animated.Value, dist: number, dur: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(val, { toValue: -dist, duration: dur, useNativeDriver: false }),
          Animated.timing(val, { toValue: 0,     duration: dur, useNativeDriver: false }),
        ])
      );
    anim(float1, 10, 2000).start();
    anim(float2,  7, 2500).start();
    anim(float3,  5, 1800).start();
  }, []);

  return (
    <View style={s.scene}>
      <Grid />

      {/* Blobs */}
      <View style={[s.blob, { width: width * 0.54, height: width * 0.54, backgroundColor: C.orange, opacity: 0.1, top: "15%", alignSelf: "center" }]} />
      <View style={[s.blob, { width: width * 0.30, height: width * 0.30, backgroundColor: C.yellow, opacity: 0.55, top: "8%",  right: "8%" }]} />
      <View style={[s.blob, { width: width * 0.18, height: width * 0.18, backgroundColor: C.coral,  opacity: 0.30, bottom: "12%", left: "6%" }]} />

      {/* Character */}
      <Character y={float1} />

      {/* Floating bar chart — top right */}
      <Animated.View style={[s.floatTR, { transform: [{ translateY: float2 }] }]}>
        <BarChart />
      </Animated.View>

      {/* Floating task card — bottom left */}
      <Animated.View style={[s.floatBL, { transform: [{ translateY: float3 }] }]}>
        <TaskBadge />
      </Animated.View>

      {/* Floating progress — bottom right */}
      <Animated.View style={[s.floatBR, { transform: [{ translateY: float2 }] }]}>
        <ProgressBadge />
      </Animated.View>

      {/* Decorative stars */}
      <Star size={18} color={C.yellow}  style={s.star1} />
      <Star size={12} color={C.orange}  style={s.star2} />
      <Star size={10} color={C.purple}  style={s.star3} />
      <Star size={14} color={C.green}   style={s.star4} />

      {/* Decorative dots */}
      <View style={[s.dot3, { backgroundColor: C.orange }]} />
      <View style={[s.dot3, { backgroundColor: C.yellow, right: 28, top: "42%" }]} />
    </View>
  );
}

/* ─────────── Screen ─────────── */
export default function OnboardingScreen() {
  const insets    = useSafeAreaInsets();
  const topPad    = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  async function go() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await AsyncStorage.setItem(ONBOARDED_KEY, "true");
    router.replace("/(tabs)");
  }

  return (
    <View style={[s.screen, { paddingTop: topPad }]}>
      {/* Logo bar */}
      <View style={s.logoBar}>
        <View style={s.logoChip}>
          <Text style={s.logoChipText}>CIE</Text>
        </View>
        <Text style={s.logoSub}>Task Manager</Text>
      </View>

      {/* Illustration */}
      <Scene />

      {/* Copy + CTA */}
      <View style={[s.copy, { paddingBottom: bottomPad + 16 }]}>
        {/* Tag line */}
        <View style={s.tagRow}>
          <View style={s.tagPill}>
            <Text style={s.tagText}>✦  Productivity App</Text>
          </View>
        </View>

        {/* Headline */}
        <Text style={s.headLine}>
          UNLEASH{"\n"}YOUR{" "}
          <View style={s.hlBox}><Text style={s.hlText}>POTENTIAL</Text></View>
        </Text>

        <Text style={s.body2}>
          Assign tasks, track progress, and collaborate with your CIE team — all in one place.
        </Text>

        {/* Dots */}
        <View style={s.dotsRow}>
          <View style={[s.dotA, { backgroundColor: C.orange }]} />
          <View style={[s.dotI, { backgroundColor: C.grey }]} />
          <View style={[s.dotI, { backgroundColor: C.grey }]} />
        </View>

        {/* CTA */}
        <TouchableOpacity style={s.cta} activeOpacity={0.85} onPress={go}>
          <Text style={s.ctaText}>Let's start  →</Text>
        </TouchableOpacity>

        {/* Sign in */}
        <TouchableOpacity onPress={() => router.push("/login")} style={s.signInBtn}>
          <Text style={s.signInText}>
            Already a member?{" "}
            <Text style={{ color: C.orange, fontFamily: "Inter_700Bold" }}>Sign in</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

/* ─────────── Styles ─────────── */
const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },

  /* Logo */
  logoBar: {
    flexDirection: "row", alignItems: "center",
    paddingHorizontal: 24, paddingTop: 10, gap: 10,
  },
  logoChip: {
    backgroundColor: C.orange, borderRadius: 10,
    paddingHorizontal: 10, paddingVertical: 5,
    borderWidth: BORDER, borderColor: C.dark,
  },
  logoChipText: { color: "#FFF", fontFamily: "Inter_700Bold", fontSize: 14 },
  logoSub: { color: C.muted, fontFamily: "Inter_500Medium", fontSize: 14 },

  /* Scene */
  scene: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    position: "relative",
  },
  blob: { position: "absolute", borderRadius: 999 },

  /* Character */
  character: {
    width: 200,
    height: 260,
    position: "relative",
    alignItems: "center",
  },
  platform: {
    position: "absolute",
    bottom: 20,
    width: 110, height: 18,
    borderRadius: 9,
    backgroundColor: C.orangeL,
    borderWidth: BORDER, borderColor: C.dark,
  },
  head: {
    position: "absolute",
    top: 10,
    width: 60, height: 60,
    borderRadius: 30,
    backgroundColor: C.skin,
    borderWidth: BORDER, borderColor: C.dark,
    zIndex: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  hair: {
    position: "absolute",
    top: -8,
    width: 56, height: 28,
    borderRadius: 15,
    backgroundColor: C.dark,
    borderWidth: BORDER, borderColor: C.dark,
  },
  eye: {
    position: "absolute",
    top: 22,
    width: 7, height: 8,
    borderRadius: 4,
    backgroundColor: C.dark,
  },
  smile: {
    position: "absolute",
    bottom: 13,
    width: 20, height: 10,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    borderWidth: 2.5,
    borderColor: C.dark,
    borderTopWidth: 0,
  },
  neck: {
    position: "absolute",
    top: 64,
    width: 14, height: 12,
    backgroundColor: C.skin,
    borderLeftWidth: BORDER, borderRightWidth: BORDER, borderColor: C.dark,
    zIndex: 9,
  },
  body: {
    position: "absolute",
    top: 68,
    width: 80, height: 90,
    borderRadius: 18,
    backgroundColor: C.yellow,
    borderWidth: BORDER, borderColor: C.dark,
    overflow: "hidden",
    zIndex: 5,
  },
  bodyAccent: {
    position: "absolute",
    top: 28, left: 0, right: 0,
    height: 18,
    backgroundColor: C.orange,
    opacity: 0.45,
  },
  bodyLogo: {
    position: "absolute",
    top: 16, left: 14,
  },
  arm: {
    position: "absolute",
    width: 20, height: 72,
    borderRadius: 12,
    backgroundColor: C.skin,
    borderWidth: BORDER, borderColor: C.dark,
    zIndex: 4,
  },
  armL: { top: 70, left: 20, transform: [{ rotate: "18deg" }] },
  armR: {
    top: 65, right: 6,
    zIndex: 15,
    alignItems: "flex-end",
  },
  tablet: {
    width: 80, height: 58,
    borderRadius: 10,
    backgroundColor: C.card,
    borderWidth: BORDER, borderColor: C.dark,
    padding: 10,
    justifyContent: "center",
    marginTop: 10,
  },
  legsWrap: {
    position: "absolute",
    bottom: 38,
    flexDirection: "row",
    gap: 8,
    zIndex: 3,
  },
  leg: {
    width: 26, height: 68,
    borderRadius: 13,
    backgroundColor: C.purple,
    borderWidth: BORDER, borderColor: C.dark,
  },
  shoesWrap: {
    position: "absolute",
    bottom: 18,
    flexDirection: "row",
    gap: 16,
    zIndex: 6,
  },
  shoe: {
    width: 38, height: 20,
    borderRadius: 10,
    borderWidth: BORDER, borderColor: C.dark,
  },

  /* Floating cards */
  floatTR: { position: "absolute", top: "10%", right: "4%" },
  floatBL: { position: "absolute", bottom: "12%", left: "2%" },
  floatBR: { position: "absolute", bottom: "20%", right: "2%" },

  chartCard: {
    backgroundColor: C.card,
    borderRadius: 16, padding: 12,
    borderWidth: BORDER, borderColor: C.dark,
    shadowColor: C.dark, shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 4 }, shadowRadius: 12,
    elevation: 4,
  },
  taskCard: {
    backgroundColor: C.card,
    borderRadius: 14, padding: 10,
    flexDirection: "row", alignItems: "center", gap: 10,
    borderWidth: BORDER, borderColor: C.dark,
    width: 150,
  },
  taskDot: { width: 10, height: 10, borderRadius: 5, flexShrink: 0 },
  progressCard: {
    backgroundColor: C.card,
    borderRadius: 14, padding: 10,
    flexDirection: "row", alignItems: "center", gap: 8,
    borderWidth: BORDER, borderColor: C.dark,
    width: 100,
  },
  ring: {
    width: 36, height: 36,
    alignItems: "center", justifyContent: "center",
  },
  ringFill: {
    position: "absolute",
    width: 36, height: 36,
    borderRadius: 18,
    borderWidth: 4,
    borderRightColor: C.grey,
    borderTopColor: C.grey,
  },
  ringText: { fontSize: 9, fontFamily: "Inter_700Bold", color: C.dark },

  /* Stars */
  star1: { position: "absolute", top: "18%", left: "10%" },
  star2: { position: "absolute", top: "30%", right: "20%" },
  star3: { position: "absolute", bottom: "28%", right: "18%" },
  star4: { position: "absolute", bottom: "14%", left: "20%" },
  dot3: {
    position: "absolute",
    width: 10, height: 10, borderRadius: 5,
    left: 24, top: "45%",
  },

  /* Copy */
  copy: {
    paddingHorizontal: 26,
    paddingTop: 10,
  },
  tagRow: { marginBottom: 10 },
  tagPill: {
    alignSelf: "flex-start",
    backgroundColor: C.yellow,
    borderRadius: 20,
    paddingHorizontal: 12, paddingVertical: 5,
    borderWidth: 1.5, borderColor: C.dark,
  },
  tagText: { fontSize: 12, fontFamily: "Inter_600SemiBold", color: C.dark },

  headLine: {
    fontSize: 30,
    fontFamily: "Inter_700Bold",
    color: C.dark,
    lineHeight: 38,
    marginBottom: 10,
  },
  hlBox: {
    backgroundColor: C.yellow,
    borderRadius: 6,
    paddingHorizontal: 6, paddingVertical: 2,
    borderWidth: 1.5, borderColor: C.dark,
  },
  hlText: {
    fontSize: 30,
    fontFamily: "Inter_700Bold",
    color: C.dark,
  },
  body2: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: C.muted,
    lineHeight: 22,
    marginBottom: 20,
  },

  dotsRow: { flexDirection: "row", gap: 6, marginBottom: 18 },
  dotA: { width: 28, height: 7, borderRadius: 4 },
  dotI: { width: 7,  height: 7, borderRadius: 4 },

  cta: {
    borderRadius: 20,
    paddingVertical: 16,
    alignItems: "center",
    backgroundColor: C.orange,
    marginBottom: 14,
    borderWidth: BORDER, borderColor: C.dark,
    shadowColor: C.orange,
    shadowOpacity: 0.35,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 12,
    elevation: 6,
  },
  ctaText: {
    color: "#FFF",
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    letterSpacing: 0.3,
  },
  signInBtn: { alignItems: "center", paddingVertical: 2 },
  signInText: { fontSize: 14, fontFamily: "Inter_400Regular", color: C.muted },
});
