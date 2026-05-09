import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export type NotifType = "announcement" | "event" | "task" | "system";

export interface AppNotification {
  id: string;
  type: NotifType;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
  href?: string;
}

interface NotifContextValue {
  notifications: AppNotification[];
  unreadCount: number;
  markRead: (id: string) => void;
  markAllRead: () => void;
  addNotification: (n: Omit<AppNotification, "id" | "read" | "createdAt">) => void;
  removeNotification: (id: string) => void;
  clearAll: () => void;
}

const NOTIF_KEY = "@cie_notifications";

const SEED: AppNotification[] = [
  {
    id: "n1",
    type: "announcement",
    title: "Q2 Hackathon — Save the Date 🚀",
    body: "We're hosting our Q2 Hackathon on June 14–15. Register your team by June 1.",
    read: false,
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    href: "/announcements",
  },
  {
    id: "n2",
    type: "event",
    title: "Reminder: Monthly All-Hands Meeting",
    body: "Happening in 3 days — Conference Room 101 at 5:30 PM. Attendance mandatory.",
    read: false,
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    href: "/events",
  },
  {
    id: "n3",
    type: "task",
    title: "Task overdue: Landing page",
    body: "The \"Landing page\" task was due yesterday. Please update its status.",
    read: false,
    createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    href: "/(tabs)/tasks",
  },
  {
    id: "n4",
    type: "announcement",
    title: "New Task Workflow Guidelines",
    body: "All tasks must include a deadline and be assigned to a vertical before going active.",
    read: true,
    createdAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    href: "/announcements",
  },
  {
    id: "n5",
    type: "system",
    title: "Welcome to CIE Task Manager",
    body: "You're all set! Explore tasks, events, and announcements from the home screen.",
    read: true,
    createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
  },
];

const NotifContext = createContext<NotifContextValue | null>(null);

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const [notifications, setNotifications] = useState<AppNotification[]>(SEED);

  useEffect(() => {
    AsyncStorage.getItem(NOTIF_KEY).then((raw) => {
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) setNotifications(parsed);
        } catch {}
      }
    });
  }, []);

  function persist(next: AppNotification[]) {
    setNotifications(next);
    AsyncStorage.setItem(NOTIF_KEY, JSON.stringify(next));
  }

  const markRead = useCallback((id: string) => {
    setNotifications((prev) => {
      const next = prev.map((n) => (n.id === id ? { ...n, read: true } : n));
      AsyncStorage.setItem(NOTIF_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const markAllRead = useCallback(() => {
    setNotifications((prev) => {
      const next = prev.map((n) => ({ ...n, read: true }));
      AsyncStorage.setItem(NOTIF_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const addNotification = useCallback(
    (n: Omit<AppNotification, "id" | "read" | "createdAt">) => {
      setNotifications((prev) => {
        const next = [
          { ...n, id: Date.now().toString(), read: false, createdAt: new Date().toISOString() },
          ...prev,
        ];
        AsyncStorage.setItem(NOTIF_KEY, JSON.stringify(next));
        return next;
      });
    },
    []
  );

  const removeNotification = useCallback((id: string) => {
    setNotifications((prev) => {
      const next = prev.filter((n) => n.id !== id);
      AsyncStorage.setItem(NOTIF_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const clearAll = useCallback(() => persist([]), []);

  return (
    <NotifContext.Provider
      value={{
        notifications,
        unreadCount: notifications.filter((n) => !n.read).length,
        markRead,
        markAllRead,
        addNotification,
        removeNotification,
        clearAll,
      }}
    >
      {children}
    </NotifContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotifContext);
  if (!ctx) throw new Error("useNotifications must be used inside NotificationProvider");
  return ctx;
}
