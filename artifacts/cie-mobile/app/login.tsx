import AsyncStorage from "@react-native-async-storage/async-storage";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Dimensions,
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
import { useColors } from "@/hooks/useColors";

const ONBOARDED_KEY = "@cie_onboarded";
const { width } = Dimensions.get("window");

function DecorativeShape() {
  return (
    <View style={deco.container} pointerEvents="none">
      <View style={deco.dotGrid}>
        {Array.from({ length: 16 }).map((_, i) => (
          <View key={i} style={deco.dot} />
        ))}
      </View>
      <View style={deco.circle} />
    </View>
  );
}

function SocialButton({ icon, label }: { icon: React.ReactNode; label: string }) {
  const colors = useColors();
  return (
    <TouchableOpacity
      style={[socialStyles.btn, { borderColor: colors.border, backgroundColor: colors.card }]}
      activeOpacity={0.7}
      onPress={() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
    >
      {icon}
    </TouchableOpacity>
  );
}

export default function LoginScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    if (!email.trim() || !password.trim()) {
      Alert.alert("Required", "Please enter your email and password.");
      return;
    }
    setLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await AsyncStorage.setItem(ONBOARDED_KEY, "true");
    setTimeout(() => {
      setLoading(false);
      router.replace("/(tabs)");
    }, 800);
  }

  async function handleSocialLogin(provider: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setLoading(true);
    await AsyncStorage.setItem(ONBOARDED_KEY, "true");
    setTimeout(() => {
      setLoading(false);
      router.replace("/(tabs)");
    }, 600);
  }

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={{
          paddingTop: topPad + 16,
          paddingBottom: bottomPad + 24,
          paddingHorizontal: 28,
          flexGrow: 1,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Back button */}
        <TouchableOpacity
          style={[styles.backBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={() => router.back()}
        >
          <Feather name="arrow-left" size={18} color={colors.foreground} />
        </TouchableOpacity>

        {/* Decorative element */}
        <DecorativeShape />

        {/* Headline */}
        <View style={styles.headlineWrap}>
          <Text style={[styles.headline, { color: colors.foreground }]}>Welcome{"\n"}Back!</Text>
          <Text style={[styles.subheadline, { color: colors.mutedForeground }]}>
            Log in to continue managing your club with ease.
          </Text>
        </View>

        {/* Email field */}
        <View style={styles.fieldWrap}>
          <Text style={[styles.fieldLabel, { color: colors.foreground }]}>Email or Phone</Text>
          <View style={[styles.inputRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="mail" size={16} color={colors.mutedForeground} style={styles.inputIcon} />
            <TextInput
              style={[styles.input, { color: colors.foreground }]}
              value={email}
              onChangeText={setEmail}
              placeholder="Enter your email or phone"
              placeholderTextColor={colors.mutedForeground}
              autoCapitalize="none"
              keyboardType="email-address"
              returnKeyType="next"
              autoComplete="email"
            />
          </View>
        </View>

        {/* Password field */}
        <View style={styles.fieldWrap}>
          <Text style={[styles.fieldLabel, { color: colors.foreground }]}>Password</Text>
          <View style={[styles.inputRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="lock" size={16} color={colors.mutedForeground} style={styles.inputIcon} />
            <TextInput
              style={[styles.input, { color: colors.foreground }]}
              value={password}
              onChangeText={setPassword}
              placeholder="Enter your password"
              placeholderTextColor={colors.mutedForeground}
              secureTextEntry={!showPassword}
              returnKeyType="done"
              onSubmitEditing={handleLogin}
            />
            <TouchableOpacity
              onPress={() => setShowPassword((v) => !v)}
              style={styles.eyeBtn}
            >
              <Feather
                name={showPassword ? "eye-off" : "eye"}
                size={16}
                color={colors.mutedForeground}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Forgot password */}
        <TouchableOpacity style={styles.forgotWrap}>
          <Text style={[styles.forgotText, { color: colors.primary }]}>Forgot Password?</Text>
        </TouchableOpacity>

        {/* Login button */}
        <TouchableOpacity
          style={[
            styles.loginBtn,
            { backgroundColor: loading ? colors.mutedForeground : colors.primary },
          ]}
          onPress={handleLogin}
          activeOpacity={0.85}
          disabled={loading}
        >
          <Text style={styles.loginBtnText}>{loading ? "Logging in…" : "Login"}</Text>
        </TouchableOpacity>

        {/* Divider */}
        <View style={styles.dividerRow}>
          <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
          <Text style={[styles.dividerText, { color: colors.mutedForeground }]}>or</Text>
          <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
        </View>

        {/* Social buttons */}
        <View style={styles.socialRow}>
          <SocialButton
            label="Google"
            icon={
              <View style={socialStyles.googleG}>
                <Text style={[socialStyles.gText, { color: "#4285F4" }]}>G</Text>
              </View>
            }
          />
          <SocialButton
            label="Apple"
            icon={<Feather name="command" size={20} color="#000000" />}
          />
          <SocialButton
            label="Microsoft"
            icon={
              <View style={socialStyles.msGrid}>
                <View style={[socialStyles.msBlock, { backgroundColor: "#F25022" }]} />
                <View style={[socialStyles.msBlock, { backgroundColor: "#7FBA00" }]} />
                <View style={[socialStyles.msBlock, { backgroundColor: "#00A4EF" }]} />
                <View style={[socialStyles.msBlock, { backgroundColor: "#FFB900" }]} />
              </View>
            }
          />
        </View>

        {/* Sign up link */}
        <View style={styles.signupRow}>
          <Text style={[styles.signupText, { color: colors.mutedForeground }]}>
            Don't have an account?{" "}
          </Text>
          <TouchableOpacity
            onPress={async () => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              await AsyncStorage.setItem(ONBOARDED_KEY, "true");
              router.replace("/(tabs)");
            }}
          >
            <Text style={[styles.signupLink, { color: colors.primary }]}>Sign up</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const deco = StyleSheet.create({
  container: {
    position: "absolute",
    top: 0,
    right: 0,
    width: 100,
    height: 100,
  },
  dotGrid: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 60,
    height: 60,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 5,
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#C4B5FD",
  },
  circle: {
    position: "absolute",
    top: 30,
    right: 28,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#7C3AED",
    opacity: 0.85,
  },
});

const socialStyles = StyleSheet.create({
  btn: {
    flex: 1,
    height: 52,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  googleG: {
    width: 22,
    height: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  gText: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  msGrid: {
    width: 20,
    height: 20,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 2,
  },
  msBlock: {
    width: 8,
    height: 8,
    borderRadius: 1,
  },
});

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    marginBottom: 20,
    alignSelf: "flex-start",
  },
  headlineWrap: {
    marginBottom: 32,
    marginTop: 8,
  },
  headline: {
    fontSize: 36,
    fontFamily: "Inter_700Bold",
    lineHeight: 44,
    marginBottom: 10,
  },
  subheadline: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
    lineHeight: 22,
  },
  fieldWrap: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    marginBottom: 8,
  },
  inputRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 14,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    height: 52,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  eyeBtn: {
    padding: 4,
    marginLeft: 8,
  },
  forgotWrap: {
    alignSelf: "flex-end",
    marginBottom: 24,
    marginTop: 4,
  },
  forgotText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  loginBtn: {
    borderRadius: 16,
    height: 54,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  loginBtnText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontFamily: "Inter_700Bold",
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  socialRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 28,
  },
  signupRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  signupText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  signupLink: {
    fontSize: 14,
    fontFamily: "Inter_700Bold",
  },
});
