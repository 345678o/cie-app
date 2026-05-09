import AsyncStorage from "@react-native-async-storage/async-storage";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useState } from "react";
import {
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
import { useUser, generateMemberId } from "@/context/UserContext";
import type { Role } from "@/context/UserContext";

const ONBOARDED_KEY = "@cie_onboarded";
const { width } = Dimensions.get("window");

const ROLE_OPTIONS: { value: Role; label: string; desc: string; icon: React.ComponentProps<typeof Feather>["name"] }[] = [
  { value: "admin",  label: "Admin",  desc: "Full access",       icon: "shield" },
  { value: "lead",   label: "Lead",   desc: "Manage your team",  icon: "star" },
  { value: "member", label: "Member", desc: "View & collaborate", icon: "user" },
];

const ROLE_COLORS: Record<Role, { bg: string; text: string; border: string }> = {
  admin:  { bg: "#EDE9FE", text: "#7C3AED", border: "#7C3AED" },
  lead:   { bg: "#DBEAFE", text: "#1D4ED8", border: "#1D4ED8" },
  member: { bg: "#F3F4F6", text: "#4B5563", border: "#9CA3AF" },
};

function makeInitials(name: string) {
  const parts = name.trim().split(" ");
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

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

export default function LoginScreen() {
  const colors = useColors();
  const { setUser } = useUser();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<Role>("member");
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    if (!email.trim()) return;
    setLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const finalName = name.trim() || (role === "admin" ? "Admin User" : role === "lead" ? "Team Lead" : "CIE Member");
    const rc = ROLE_COLORS[role];

    setUser({
      name: finalName,
      email: email.trim(),
      initials: makeInitials(finalName),
      role,
      department: role === "admin" ? "Operations & Finance" : role === "lead" ? "Technical" : "General",
      color: rc.text,
      memberId: generateMemberId(),
      memberStatus: "active",
      joinedYear: new Date().getFullYear(),
    });

    await AsyncStorage.setItem(ONBOARDED_KEY, "true");
    setTimeout(() => {
      setLoading(false);
      router.replace("/(tabs)");
    }, 700);
  }

  const rc = ROLE_COLORS[role];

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

        <DecorativeShape />

        {/* Headline */}
        <View style={styles.headlineWrap}>
          <Text style={[styles.headline, { color: colors.foreground }]}>Let's get{"\n"}you set up!</Text>
          <Text style={[styles.subheadline, { color: colors.mutedForeground }]}>
            Choose your role, enter your details and jump in.
          </Text>
        </View>

        {/* Role picker */}
        <Text style={[styles.fieldLabel, { color: colors.foreground, marginBottom: 10 }]}>I am a…</Text>
        <View style={styles.roleRow}>
          {ROLE_OPTIONS.map((opt) => {
            const active = role === opt.value;
            const c = ROLE_COLORS[opt.value];
            return (
              <TouchableOpacity
                key={opt.value}
                style={[
                  styles.roleChip,
                  {
                    backgroundColor: active ? c.bg : colors.card,
                    borderColor: active ? c.border : colors.border,
                    borderWidth: active ? 2 : 1,
                  },
                ]}
                onPress={() => { Haptics.selectionAsync(); setRole(opt.value); }}
                activeOpacity={0.8}
              >
                <View style={[styles.roleIconWrap, { backgroundColor: active ? c.text : colors.muted }]}>
                  <Feather name={opt.icon} size={14} color={active ? "#FFF" : colors.mutedForeground} />
                </View>
                <Text style={[styles.roleLabel, { color: active ? c.text : colors.foreground }]}>{opt.label}</Text>
                <Text style={[styles.roleDesc, { color: active ? c.text : colors.mutedForeground }]}>{opt.desc}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Name field */}
        <View style={[styles.fieldWrap, { marginTop: 20 }]}>
          <Text style={[styles.fieldLabel, { color: colors.foreground }]}>Full Name</Text>
          <View style={[styles.inputRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="user" size={16} color={colors.mutedForeground} style={styles.inputIcon} />
            <TextInput
              style={[styles.input, { color: colors.foreground }]}
              value={name}
              onChangeText={setName}
              placeholder="Enter your name"
              placeholderTextColor={colors.mutedForeground}
              autoCapitalize="words"
              returnKeyType="next"
            />
          </View>
        </View>

        {/* Email field */}
        <View style={styles.fieldWrap}>
          <Text style={[styles.fieldLabel, { color: colors.foreground }]}>Email</Text>
          <View style={[styles.inputRow, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="mail" size={16} color={colors.mutedForeground} style={styles.inputIcon} />
            <TextInput
              style={[styles.input, { color: colors.foreground }]}
              value={email}
              onChangeText={setEmail}
              placeholder="Enter your email"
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
            <TouchableOpacity onPress={() => setShowPassword((v) => !v)} style={styles.eyeBtn}>
              <Feather name={showPassword ? "eye-off" : "eye"} size={16} color={colors.mutedForeground} />
            </TouchableOpacity>
          </View>
        </View>

        <TouchableOpacity style={styles.forgotWrap}>
          <Text style={[styles.forgotText, { color: colors.primary }]}>Forgot Password?</Text>
        </TouchableOpacity>

        {/* Login button */}
        <TouchableOpacity
          style={[styles.loginBtn, { backgroundColor: loading ? colors.mutedForeground : rc.text }]}
          onPress={handleLogin}
          activeOpacity={0.85}
          disabled={loading || !email.trim()}
        >
          <Feather name="log-in" size={18} color="#FFF" />
          <Text style={styles.loginBtnText}>{loading ? "Logging in…" : `Log in as ${role.charAt(0).toUpperCase() + role.slice(1)}`}</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const deco = StyleSheet.create({
  container: { position: "absolute", top: 0, right: 0, width: 100, height: 100 },
  dotGrid: {
    position: "absolute", top: 10, right: 10, width: 60, height: 60,
    flexDirection: "row", flexWrap: "wrap", gap: 5,
  },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: "#C4B5FD" },
  circle: {
    position: "absolute", top: 30, right: 28, width: 36, height: 36,
    borderRadius: 18, backgroundColor: "#7C3AED", opacity: 0.85,
  },
});

const styles = StyleSheet.create({
  root: { flex: 1 },
  backBtn: {
    width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center",
    borderWidth: 1, marginBottom: 20, alignSelf: "flex-start",
  },
  headlineWrap: { marginBottom: 28, marginTop: 8 },
  headline: { fontSize: 36, fontFamily: "Inter_700Bold", lineHeight: 44, marginBottom: 10 },
  subheadline: { fontSize: 15, fontFamily: "Inter_400Regular", lineHeight: 22 },
  roleRow: { flexDirection: "row", gap: 8 },
  roleChip: {
    flex: 1, borderRadius: 16, padding: 12, alignItems: "center", gap: 6,
  },
  roleIconWrap: { width: 32, height: 32, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  roleLabel: { fontSize: 13, fontFamily: "Inter_700Bold" },
  roleDesc: { fontSize: 10, fontFamily: "Inter_400Regular", textAlign: "center" },
  fieldWrap: { marginBottom: 16 },
  fieldLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", marginBottom: 8 },
  inputRow: {
    flexDirection: "row", alignItems: "center", borderRadius: 14, borderWidth: 1.5,
    paddingHorizontal: 14, height: 52,
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  eyeBtn: { padding: 4, marginLeft: 8 },
  forgotWrap: { alignSelf: "flex-end", marginBottom: 24, marginTop: 4 },
  forgotText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  loginBtn: {
    borderRadius: 16, height: 54, alignItems: "center", justifyContent: "center",
    marginBottom: 20, flexDirection: "row", gap: 10,
  },
  loginBtnText: { color: "#FFFFFF", fontSize: 16, fontFamily: "Inter_700Bold" },
});
