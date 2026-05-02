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

const { width, height } = Dimensions.get("window");
const ONBOARDED_KEY = "@cie_onboarded";

const ORANGE  = "#F97316";
const CORAL   = "#FB923C";
const YELLOW  = "#FCD34D";
const PURPLE  = "#7C3AED";
const GREEN   = "#22C55E";
const BG      = "#FAF8F3";
const DARK    = "#1C1917";

/* ── Grid background ── */
function GridBg() {
  const cols = Math.ceil(width / 28) + 1;
  const rows = 10;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {Array.from({ length: rows }).map((_, r) => (
        <View key={r} style={{ flexDirection: "row", marginTop: r === 0 ? 0 : 0 }}>
          {Array.from({ length: cols }).map((_, c) => (
            <View
              key={c}
              style={{
                width: 28, height: 28,
                borderRightWidth: 1, borderBottomWidth: 1,
                borderColor: "rgba(0,0,0,0.06)",
              }}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

/* ── Corporate memphis figure ── */
function Figure() {
  const float = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(float, { toValue: -10, duration: 1800, useNativeDriver: false }),
        Animated.timing(float, { toValue: 0,   duration: 1800, useNativeDriver: false }),
      ])
    ).start();
  }, []);

  return (
    <Animated.View style={[styles.figureWrap, { transform: [{ translateY: float }] }]}>
      {/* Shadow blob */}
      <View style={styles.shadow} />

      {/* ── Left arm (behind body) ── */}
      <View style={[styles.arm, styles.armLeft]} />

      {/* ── Body / torso ── */}
      <View style={styles.torso}>
        {/* Shirt stripe */}
        <View style={styles.torsoStripe} />
      </View>

      {/* ── Head ── */}
      <View style={styles.head}>
        {/* Eyes */}
        <View style={styles.eyeRow}>
          <View style={styles.eye} />
          <View style={styles.eye} />
        </View>
        {/* Smile */}
        <View style={styles.smile} />
        {/* Hair */}
        <View style={styles.hair} />
      </View>

      {/* ── Right arm holding tablet ── */}
      <View style={styles.armRight}>
        {/* Tablet */}
        <View style={styles.tablet}>
          <View style={[styles.tabletBar, { width: "70%", backgroundColor: ORANGE }]} />
          <View style={[styles.tabletBar, { width: "50%", backgroundColor: YELLOW, marginTop: 4 }]} />
          <View style={[styles.tabletBar, { width: "85%", backgroundColor: "#E5E7EB", marginTop: 4 }]} />
        </View>
      </View>

      {/* ── Legs ── */}
      <View style={styles.legsRow}>
        <View style={[styles.leg, { transform: [{ rotate: "-10deg" }] }]} />
        <View style={[styles.leg, { transform: [{ rotate: "10deg" }] }]} />
      </View>

      {/* ── Shoes ── */}
      <View style={styles.shoesRow}>
        <View style={[styles.shoe, { backgroundColor: GREEN }]} />
        <View style={[styles.shoe, { backgroundColor: ORANGE }]} />
      </View>

      {/* ── Floating chart badge ── */}
      <View style={styles.chartBadge}>
        <View style={styles.chartBars}>
          {[40, 65, 50, 80, 60].map((h, i) => (
            <View
              key={i}
              style={[styles.bar, { height: h * 0.4, backgroundColor: i === 3 ? ORANGE : "#E5E7EB" }]}
            />
          ))}
        </View>
      </View>

      {/* ── Floating task chip ── */}
      <View style={styles.taskChip}>
        <View style={[styles.taskDot, { backgroundColor: ORANGE }]} />
        <View style={{ gap: 3 }}>
          <View style={{ width: 56, height: 6, borderRadius: 3, backgroundColor: DARK }} />
          <View style={{ width: 40, height: 5, borderRadius: 2.5, backgroundColor: "#D1D5DB" }} />
        </View>
      </View>
    </Animated.View>
  );
}

export default function OnboardingScreen() {
  const insets   = useSafeAreaInsets();
  const topPad   = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  async function handleGetStarted() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await AsyncStorage.setItem(ONBOARDED_KEY, "true");
    router.replace("/(tabs)");
  }

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      {/* ── Top logo ── */}
      <View style={styles.logoRow}>
        <View style={styles.logoChip}>
          <Text style={styles.logoText}>CIE</Text>
        </View>
        <Text style={styles.logoLabel}>Task Manager</Text>
      </View>

      {/* ── Illustration zone ── */}
      <View style={styles.illustrationZone}>
        <GridBg />

        {/* Background blobs */}
        <View style={[styles.blob, styles.blobBig,  { backgroundColor: ORANGE, opacity: 0.12 }]} />
        <View style={[styles.blob, styles.blobMed,  { backgroundColor: YELLOW, opacity: 0.55 }]} />
        <View style={[styles.blob, styles.blobSmall, { backgroundColor: CORAL, opacity: 0.25 }]} />

        <Figure />
      </View>

      {/* ── Copy ── */}
      <View style={[styles.content, { paddingBottom: bottomPad + 20 }]}>
        <Text style={styles.headline}>
          UNLEASH YOUR{"\n"}
          <View style={styles.highlightBox}>
            <Text style={styles.highlightText}>PRODUCTIVITY</Text>
          </View>
          {" "}POTENTIAL
        </Text>

        <Text style={styles.sub}>
          Assign tasks, track progress, and collaborate with your CIE team — all in one place.
        </Text>

        {/* Dots */}
        <View style={styles.dots}>
          <View style={[styles.dotActive, { backgroundColor: ORANGE }]} />
          <View style={[styles.dotInactive, { backgroundColor: "#D1D5DB" }]} />
          <View style={[styles.dotInactive, { backgroundColor: "#D1D5DB" }]} />
        </View>

        <TouchableOpacity
          style={[styles.cta, { backgroundColor: ORANGE }]}
          activeOpacity={0.85}
          onPress={handleGetStarted}
        >
          <Text style={styles.ctaText}>Let's start</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push("/login")} style={styles.signinBtn}>
          <Text style={styles.signinText}>
            Already a member?{" "}
            <Text style={{ color: ORANGE, fontFamily: "Inter_600SemiBold" }}>Sign in</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const OUTLINE = 2.5;
const OL      = DARK;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG,
  },
  logoRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 10,
    gap: 10,
  },
  logoChip: {
    backgroundColor: ORANGE,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: OUTLINE,
    borderColor: DARK,
  },
  logoText: { color: "#FFF", fontFamily: "Inter_700Bold", fontSize: 14 },
  logoLabel: { color: "#9CA3AF", fontFamily: "Inter_500Medium", fontSize: 14 },

  /* Illustration */
  illustrationZone: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  blob: { position: "absolute", borderRadius: 999 },
  blobBig:   { width: width * 0.6,  height: width * 0.6 },
  blobMed:   { width: width * 0.28, height: width * 0.28, top: "12%",  right: "12%" },
  blobSmall: { width: width * 0.18, height: width * 0.18, bottom: "8%", left: "10%" },

  /* Figure */
  figureWrap: {
    width: 180,
    height: 240,
    alignItems: "center",
    position: "relative",
  },
  shadow: {
    position: "absolute",
    bottom: 0,
    width: 100,
    height: 16,
    borderRadius: 50,
    backgroundColor: "rgba(0,0,0,0.1)",
  },
  /* Head */
  head: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#FDDCBC",
    borderWidth: OUTLINE,
    borderColor: OL,
    position: "absolute",
    top: 0,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
  eyeRow: { flexDirection: "row", gap: 10, marginBottom: 4 },
  eye: { width: 6, height: 7, borderRadius: 3, backgroundColor: DARK },
  smile: {
    width: 18, height: 10,
    borderBottomLeftRadius: 10, borderBottomRightRadius: 10,
    borderWidth: 2, borderColor: DARK, borderTopWidth: 0,
  },
  hair: {
    position: "absolute",
    top: -6,
    width: 50,
    height: 22,
    borderRadius: 12,
    backgroundColor: DARK,
    borderWidth: OUTLINE,
    borderColor: OL,
  },
  /* Torso */
  torso: {
    position: "absolute",
    top: 44,
    width: 68,
    height: 80,
    borderRadius: 14,
    backgroundColor: YELLOW,
    borderWidth: OUTLINE,
    borderColor: OL,
    overflow: "hidden",
    zIndex: 5,
  },
  torsoStripe: {
    position: "absolute",
    top: 28,
    left: 0, right: 0,
    height: 14,
    backgroundColor: ORANGE,
    opacity: 0.5,
  },
  /* Arms */
  arm: {
    position: "absolute",
    width: 20,
    height: 60,
    borderRadius: 10,
    backgroundColor: "#FDDCBC",
    borderWidth: OUTLINE,
    borderColor: OL,
    zIndex: 4,
  },
  armLeft: { top: 58, left: 16, transform: [{ rotate: "20deg" }] },
  armRight: {
    position: "absolute",
    top: 52,
    right: 4,
    zIndex: 15,
    alignItems: "center",
  },
  tablet: {
    width: 72,
    height: 54,
    borderRadius: 8,
    backgroundColor: "#FFF",
    borderWidth: OUTLINE,
    borderColor: OL,
    padding: 8,
    justifyContent: "center",
  },
  tabletBar: { height: 6, borderRadius: 3 },
  /* Legs */
  legsRow: {
    position: "absolute",
    bottom: 38,
    flexDirection: "row",
    gap: 8,
    zIndex: 3,
  },
  leg: {
    width: 22,
    height: 58,
    borderRadius: 11,
    backgroundColor: PURPLE,
    borderWidth: OUTLINE,
    borderColor: OL,
  },
  /* Shoes */
  shoesRow: {
    position: "absolute",
    bottom: 16,
    flexDirection: "row",
    gap: 14,
    zIndex: 4,
  },
  shoe: {
    width: 34,
    height: 18,
    borderRadius: 9,
    borderWidth: OUTLINE,
    borderColor: OL,
  },
  /* Floating badges */
  chartBadge: {
    position: "absolute",
    top: 10,
    right: -28,
    backgroundColor: "#FFF",
    borderRadius: 14,
    padding: 10,
    borderWidth: OUTLINE,
    borderColor: OL,
    zIndex: 20,
  },
  chartBars: { flexDirection: "row", alignItems: "flex-end", gap: 4, height: 32 },
  bar: { width: 8, borderRadius: 3 },
  taskChip: {
    position: "absolute",
    bottom: 48,
    left: -32,
    backgroundColor: "#FFF",
    borderRadius: 12,
    padding: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: OUTLINE,
    borderColor: OL,
    zIndex: 20,
  },
  taskDot: { width: 10, height: 10, borderRadius: 5 },

  /* Copy */
  content: {
    paddingHorizontal: 28,
    paddingTop: 12,
  },
  headline: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: DARK,
    lineHeight: 36,
    marginBottom: 12,
  },
  highlightBox: {
    backgroundColor: YELLOW,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: DARK,
  },
  highlightText: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    color: DARK,
  },
  sub: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: "#6B7280",
    lineHeight: 22,
    marginBottom: 24,
  },
  dots: { flexDirection: "row", gap: 6, marginBottom: 22 },
  dotActive:  { width: 24, height: 7, borderRadius: 4 },
  dotInactive: { width: 7, height: 7, borderRadius: 4 },
  cta: {
    borderRadius: 18,
    paddingVertical: 16,
    alignItems: "center",
    marginBottom: 14,
    borderWidth: OUTLINE,
    borderColor: DARK,
  },
  ctaText: {
    color: "#FFF",
    fontSize: 16,
    fontFamily: "Inter_700Bold",
  },
  signinBtn: { alignItems: "center", paddingVertical: 4 },
  signinText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    color: "#9CA3AF",
  },
});
