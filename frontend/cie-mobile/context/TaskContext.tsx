import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export type Priority = "high" | "medium" | "low";
export type Status = "pending" | "accepted" | "in_progress" | "completed" | "approved" | "rejected";

export interface Assignee {
  id: string;
  name: string;
  color: string;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  status: Status;
  deadline: string; // ISO date string
  assignees: Assignee[];
  attachmentCount: number;
  progress: number;
  departmentId?: string;
  verticalId?: string;
  createdAt: string;
}

interface TaskContextValue {
  tasks: Task[];
  addTask: (task: Omit<Task, "id" | "createdAt" | "progress">) => void;
  updateTask: (id: string, updates: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  getTask: (id: string) => Task | undefined;
  todayTasks: Task[];
  upcomingTasks: Task[];
  isLoading: boolean;
}

const TaskContext = createContext<TaskContextValue | null>(null);

const STORAGE_KEY = "@cie_tasks";

const SAMPLE_ASSIGNEES: Assignee[] = [
  { id: "1", name: "Alex Kim", color: "#7C3AED" },
  { id: "2", name: "Sam Park", color: "#F59E0B" },
  { id: "3", name: "Jordan Lee", color: "#22C55E" },
  { id: "4", name: "Casey Wong", color: "#EF4444" },
];

const today = new Date();
const addDays = (d: Date, n: number) => {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r.toISOString();
};

const SAMPLE_TASKS: Task[] = [
  {
    id: "1",
    title: "Create dashboard",
    description: "Build the analytics dashboard for CIE platform with charts and KPIs.",
    priority: "high",
    status: "in_progress",
    deadline: addDays(today, 3),
    assignees: [SAMPLE_ASSIGNEES[0], SAMPLE_ASSIGNEES[1], SAMPLE_ASSIGNEES[2], SAMPLE_ASSIGNEES[3]],
    attachmentCount: 2,
    progress: 45,
    departmentId: "tech",
    createdAt: addDays(today, -5),
  },
  {
    id: "2",
    title: "Landing page",
    description: "Design and develop the CIE landing page with full responsiveness.",
    priority: "high",
    status: "accepted",
    deadline: addDays(today, 0),
    assignees: [SAMPLE_ASSIGNEES[1], SAMPLE_ASSIGNEES[2]],
    attachmentCount: 2,
    progress: 70,
    createdAt: addDays(today, -3),
  },
  {
    id: "3",
    title: "1 shot dribbble",
    description: "Create a design shot showcasing the CIE mobile app for Dribbble.",
    priority: "medium",
    status: "pending",
    deadline: addDays(today, 1),
    assignees: [SAMPLE_ASSIGNEES[0]],
    attachmentCount: 1,
    progress: 0,
    createdAt: addDays(today, -2),
  },
  {
    id: "4",
    title: "Redesign fitness website",
    description: "Complete redesign of the fitness client website with new branding.",
    priority: "low",
    status: "pending",
    deadline: addDays(today, 5),
    assignees: [SAMPLE_ASSIGNEES[2], SAMPLE_ASSIGNEES[3]],
    attachmentCount: 0,
    progress: 0,
    createdAt: addDays(today, -1),
  },
  {
    id: "5",
    title: "Sponsor deck",
    description: "Prepare sponsorship deck for CIE annual event.",
    priority: "high",
    status: "completed",
    deadline: addDays(today, -2),
    assignees: [SAMPLE_ASSIGNEES[3]],
    attachmentCount: 3,
    progress: 100,
    departmentId: "promo",
    createdAt: addDays(today, -10),
  },
];

export function TaskProvider({ children }: { children: React.ReactNode }) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadTasks();
  }, []);

  async function loadTasks() {
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY);
      if (stored) {
        setTasks(JSON.parse(stored));
      } else {
        setTasks(SAMPLE_TASKS);
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(SAMPLE_TASKS));
      }
    } catch {
      setTasks(SAMPLE_TASKS);
    } finally {
      setIsLoading(false);
    }
  }

  async function saveTasks(newTasks: Task[]) {
    setTasks(newTasks);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newTasks));
  }

  const addTask = useCallback((task: Omit<Task, "id" | "createdAt" | "progress">) => {
    const newTask: Task = {
      ...task,
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      createdAt: new Date().toISOString(),
      progress: 0,
    };
    saveTasks([newTask, ...tasks]);
  }, [tasks]);

  const updateTask = useCallback((id: string, updates: Partial<Task>) => {
    const updated = tasks.map((t) => (t.id === id ? { ...t, ...updates } : t));
    saveTasks(updated);
  }, [tasks]);

  const deleteTask = useCallback((id: string) => {
    saveTasks(tasks.filter((t) => t.id !== id));
  }, [tasks]);

  const getTask = useCallback((id: string) => tasks.find((t) => t.id === id), [tasks]);

  const todayStr = today.toDateString();
  const todayTasks = tasks.filter((t) => {
    const d = new Date(t.deadline);
    return d.toDateString() === todayStr || d < today;
  });

  const upcomingTasks = tasks.filter((t) => {
    const d = new Date(t.deadline);
    return d > today;
  });

  return (
    <TaskContext.Provider value={{ tasks, addTask, updateTask, deleteTask, getTask, todayTasks, upcomingTasks, isLoading }}>
      {children}
    </TaskContext.Provider>
  );
}

export function useTaskContext() {
  const ctx = useContext(TaskContext);
  if (!ctx) throw new Error("useTaskContext must be inside TaskProvider");
  return ctx;
}

export function getDaysLeft(deadline: string): number {
  const d = new Date(deadline);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  d.setHours(0, 0, 0, 0);
  return Math.round((d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}
