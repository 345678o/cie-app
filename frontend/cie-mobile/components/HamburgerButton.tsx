import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React from "react";
import { StyleSheet, TouchableOpacity } from "react-native";
import { useSidebar } from "@/context/SidebarContext";
import { useColors } from "@/hooks/useColors";

export function HamburgerButton() {
  const { openSidebar } = useSidebar();
  const colors = useColors();

  return (
    <TouchableOpacity
      style={[styles.btn, { backgroundColor: colors.card, borderColor: colors.border }]}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        openSidebar();
      }}
      activeOpacity={0.7}
    >
      <Feather name="menu" size={18} color={colors.foreground} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
});
