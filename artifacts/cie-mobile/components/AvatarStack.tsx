import React from "react";
import { StyleSheet, Text, View } from "react-native";
import type { Assignee } from "@/context/TaskContext";

interface Props {
  assignees: Assignee[];
  size?: number;
  max?: number;
  light?: boolean;
}

export function AvatarStack({ assignees, size = 28, max = 4, light }: Props) {
  const shown = assignees.slice(0, max);
  const extra = assignees.length - shown.length;
  const overlap = size * 0.35;

  return (
    <View style={[styles.row, { height: size }]}>
      {shown.map((a, i) => (
        <View
          key={a.id}
          style={[
            styles.avatar,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: a.color,
              marginLeft: i === 0 ? 0 : -overlap,
              zIndex: shown.length - i,
              borderWidth: 2,
              borderColor: light ? "#7C3AED" : "#FFFFFF",
            },
          ]}
        >
          <Text style={[styles.initials, { fontSize: size * 0.35 }]}>
            {a.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
          </Text>
        </View>
      ))}
      {extra > 0 && (
        <View
          style={[
            styles.avatar,
            styles.extra,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              marginLeft: -overlap,
              borderColor: light ? "#7C3AED" : "#FFFFFF",
            },
          ]}
        >
          <Text style={[styles.extraText, { fontSize: size * 0.32 }]}>+{extra}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
  },
  avatar: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
  },
  initials: {
    color: "#FFFFFF",
    fontFamily: "Inter_700Bold",
  },
  extra: {
    backgroundColor: "rgba(255,255,255,0.3)",
    borderWidth: 2,
  },
  extraText: {
    color: "#FFFFFF",
    fontFamily: "Inter_600SemiBold",
  },
});
