import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React from "react";
import {
  Dimensions,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";

const { width } = Dimensions.get("window");
const ONBOARDED_KEY = "@cie_onboarded";

function IllustrationShape() {
  const colors = useColors();
  return (
    <View style={styles.illustration}>
      <View style={[styles.bigCircle, { backgroundColor: colors.primary }]} />
      <View style={[styles.medCircle, { backgroundColor: colors.accent }]} />
      <View style={[styles.smallCircle, { backgroundColor: colors.medium + "33" }]} />
      <View style={[styles.card1, { backgroundColor: "#FFFFFF", shadowColor: colors.primary }]}>
        <View style={[styles.cardBar, { backgroundColor: colors.primary, width: "70%" }]} />
        <View style={[styles.cardBar, { backgroundColor: colors.muted, width: "45%", marginTop: 6 }]} />
        <View style={styles.cardDot}>
          <View style={[styles.dot, { backgroundColor: colors.high }]} />
          <View style={[styles.dot, { backgroundColor: colors.medium }]} />
          <View style={[styles.dot, { backgroundColor: colors.low }]} />
        </View>
      </View>
      <View style={[styles.card2, { backgroundColor: colors.primary }]}>
        <View style={[styles.cardBar, { backgroundColor: "rgba(255,255,255,0.5)", width: "60%" }]} />
        <View style={[styles.cardBar, { backgroundColor: "rgba(255,255,255,0.3)", width: "40%", marginTop: 6 }]} />
      </View>
    </View>
  );
}

export default function OnboardingScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  async function handleGetStarted() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await AsyncStorage.setItem(ONBOARDED_KEY, "true");
    router.replace("/(tabs)");
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background, paddingTop: topPad }]}>
      <View style={styles.header}>
        <View style={[styles.logoChip, { backgroundColor: colors.primary }]}>
          <Text style={styles.logoText}>CIE</Text>
        </View>
        <Text style={[styles.logoLabel, { color: colors.mutedForeground }]}>Task Manager</Text>
      </View>

      <IllustrationShape />

      <View style={[styles.content, { paddingBottom: bottomPad + 24 }]}>
        <Text style={[styles.headline, { color: colors.foreground }]}>
          Unleash your{"\n"}productivity potential
        </Text>
        <Text style={[styles.sub, { color: colors.mutedForeground }]}>
          Assign tasks, track progress, and collaborate with your CIE team — all in one place.
        </Text>

        <View style={styles.indicators}>
          <View style={[styles.dot2, { backgroundColor: colors.primary }]} />
          <View style={[styles.dot2, { backgroundColor: colors.border }]} />
          <View style={[styles.dot2, { backgroundColor: colors.border }]} />
        </View>

        <TouchableOpacity
          style={[styles.cta, { backgroundColor: colors.primary }]}
          activeOpacity={0.85}
          onPress={handleGetStarted}
        >
          <Text style={styles.ctaText}>Get Started</Text>
        </TouchableOpacity>

        <TouchableOpacity onPress={() => router.push("/login")} style={styles.signinBtn}>
          <Text style={[styles.signinText, { color: colors.mutedForeground }]}>
            Already a member?{" "}
            <Text style={{ color: colors.primary, fontFamily: "Inter_600SemiBold" }}>Sign in</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 24,
    paddingTop: 16,
    gap: 10,
  },
  logoChip: {
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  logoText: {
    color: "#FFFFFF",
    fontFamily: "Inter_700Bold",
    fontSize: 16,
  },
  logoLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 14,
  },
  illustration: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  bigCircle: {
    width: width * 0.55,
    height: width * 0.55,
    borderRadius: (width * 0.55) / 2,
    opacity: 0.15,
    position: "absolute",
  },
  medCircle: {
    width: width * 0.35,
    height: width * 0.35,
    borderRadius: (width * 0.35) / 2,
    position: "absolute",
    top: "15%",
    right: "10%",
    opacity: 0.6,
  },
  smallCircle: {
    width: width * 0.2,
    height: width * 0.2,
    borderRadius: (width * 0.2) / 2,
    position: "absolute",
    bottom: "20%",
    left: "8%",
  },
  card1: {
    width: width * 0.55,
    borderRadius: 16,
    padding: 16,
    position: "absolute",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
  },
  cardBar: {
    height: 10,
    borderRadius: 5,
  },
  cardDot: {
    flexDirection: "row",
    gap: 6,
    marginTop: 12,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  card2: {
    width: width * 0.45,
    borderRadius: 14,
    padding: 14,
    position: "absolute",
    bottom: "10%",
    right: "5%",
  },
  content: {
    paddingHorizontal: 28,
  },
  headline: {
    fontSize: 32,
    fontFamily: "Inter_700Bold",
    lineHeight: 40,
    marginBottom: 14,
  },
  sub: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    lineHeight: 23,
    marginBottom: 28,
  },
  indicators: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 24,
  },
  dot2: {
    width: 22,
    height: 6,
    borderRadius: 3,
  },
  cta: {
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: "center",
    marginBottom: 16,
  },
  ctaText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontFamily: "Inter_700Bold",
  },
  signinBtn: {
    alignItems: "center",
    paddingVertical: 4,
  },
  signinText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
});
