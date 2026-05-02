import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { Priority } from "@/context/TaskContext";
import { useTaskContext } from "@/context/TaskContext";
import { useColors } from "@/hooks/useColors";

const PRIORITIES: { label: string; value: Priority }[] = [
  { label: "High", value: "high" },
  { label: "Medium", value: "medium" },
  { label: "Low", value: "low" },
];

const DAYS_OF_WEEK = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function getWeekDays() {
  const days = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    days.push(d);
  }
  return days;
}

export default function CreateTaskScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const { addTask } = useTaskContext();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [isSubmitting, setIsSubmitting] = useState(false);

  const weekDays = getWeekDays();

  function handleCreate() {
    if (!title.trim()) {
      Alert.alert("Required", "Please enter a task title.");
      return;
    }
    setIsSubmitting(true);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const deadline = new Date(selectedDate);
    deadline.setHours(23, 59, 59, 0);
    addTask({
      title: title.trim(),
      description: description.trim(),
      priority,
      status: "pending",
      deadline: deadline.toISOString(),
      assignees: [],
      attachmentCount: 0,
    });
    setTimeout(() => {
      router.back();
    }, 300);
  }

  const priorityColors: Record<Priority, { color: string; bg: string }> = {
    high: { color: colors.high, bg: colors.highBg },
    medium: { color: colors.medium, bg: colors.mediumBg },
    low: { color: colors.low, bg: colors.lowBg },
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: bottomPad + 24 }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* Week calendar */}
      <View style={styles.sectionWrap}>
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Deadline</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.weekRow}>
            {weekDays.map((day) => {
              const isSelected = day.toDateString() === selectedDate.toDateString();
              const dayIdx = day.getDay();
              return (
                <TouchableOpacity
                  key={day.toISOString()}
                  style={[
                    styles.dayBtn,
                    {
                      backgroundColor: isSelected ? colors.primary : colors.card,
                      borderColor: isSelected ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setSelectedDate(day);
                  }}
                >
                  <Text
                    style={[
                      styles.dayName,
                      { color: isSelected ? "rgba(255,255,255,0.7)" : colors.mutedForeground },
                    ]}
                  >
                    {DAYS_OF_WEEK[dayIdx]}
                  </Text>
                  <Text
                    style={[
                      styles.dayNum,
                      { color: isSelected ? "#FFFFFF" : colors.foreground },
                    ]}
                  >
                    {day.getDate()}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>
      </View>

      {/* Task name */}
      <View style={styles.sectionWrap}>
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Task name</Text>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              color: colors.foreground,
            },
          ]}
          value={title}
          onChangeText={setTitle}
          placeholder="Enter task title..."
          placeholderTextColor={colors.mutedForeground}
          returnKeyType="next"
          maxLength={80}
        />
      </View>

      {/* Description */}
      <View style={styles.sectionWrap}>
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Description</Text>
        <TextInput
          style={[
            styles.input,
            styles.textarea,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              color: colors.foreground,
            },
          ]}
          value={description}
          onChangeText={setDescription}
          placeholder="Describe the task..."
          placeholderTextColor={colors.mutedForeground}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
          maxLength={300}
        />
      </View>

      {/* Priority */}
      <View style={styles.sectionWrap}>
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Priority</Text>
        <View style={styles.priorityRow}>
          {PRIORITIES.map((p) => {
            const isSelected = priority === p.value;
            const pc = priorityColors[p.value];
            return (
              <TouchableOpacity
                key={p.value}
                style={[
                  styles.priorityBtn,
                  {
                    backgroundColor: isSelected ? pc.bg : colors.card,
                    borderColor: isSelected ? pc.color : colors.border,
                  },
                ]}
                onPress={() => {
                  Haptics.selectionAsync();
                  setPriority(p.value);
                }}
              >
                <Text
                  style={[
                    styles.priorityText,
                    { color: isSelected ? pc.color : colors.mutedForeground },
                  ]}
                >
                  {p.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Selected date display */}
      <View style={[styles.dateDisplay, { backgroundColor: colors.secondary, borderColor: colors.accent }]}>
        <Feather name="calendar" size={14} color={colors.primary} />
        <Text style={[styles.dateDisplayText, { color: colors.primary }]}>
          Due:{" "}
          {selectedDate.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
        </Text>
      </View>

      {/* Submit */}
      <TouchableOpacity
        style={[
          styles.createBtn,
          { backgroundColor: isSubmitting ? colors.mutedForeground : colors.primary },
        ]}
        onPress={handleCreate}
        activeOpacity={0.85}
        disabled={isSubmitting}
      >
        <Text style={styles.createBtnText}>{isSubmitting ? "Creating…" : "Create Task"}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  sectionWrap: {
    marginBottom: 18,
  },
  sectionLabel: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    marginBottom: 8,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  weekRow: {
    flexDirection: "row",
    gap: 8,
  },
  dayBtn: {
    width: 52,
    height: 64,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    gap: 2,
  },
  dayName: {
    fontSize: 11,
    fontFamily: "Inter_500Medium",
  },
  dayNum: {
    fontSize: 18,
    fontFamily: "Inter_700Bold",
  },
  input: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
  textarea: {
    minHeight: 88,
    paddingTop: 12,
  },
  priorityRow: {
    flexDirection: "row",
    gap: 10,
  },
  priorityBtn: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: "center",
    borderWidth: 1.5,
  },
  priorityText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  dateDisplay: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    marginBottom: 20,
  },
  dateDisplayText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  createBtn: {
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: "center",
  },
  createBtnText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontFamily: "Inter_700Bold",
  },
});
