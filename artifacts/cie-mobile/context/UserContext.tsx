import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export type Role = "admin" | "lead" | "member";
export type MemberStatus = "active" | "inactive" | "alumni";

export interface CIEUser {
  name: string;
  email: string;
  initials: string;
  role: Role;
  department: string;
  color: string;
  memberId: string;
  memberStatus: MemberStatus;
  joinedYear: number;
}

interface UserContextValue {
  user: CIEUser;
  setUser: (u: Partial<CIEUser>) => void;
  isAdmin: boolean;
  isLead: boolean;
  isMember: boolean;
  isLoading: boolean;
}

export function generateMemberId(): string {
  const year = new Date().getFullYear();
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `CIE-${year}-${suffix}`;
}

const DEFAULT_USER: CIEUser = {
  name: "CIE Member",
  email: "member@cie.in",
  initials: "CM",
  role: "member",
  department: "General",
  color: "#7C3AED",
  memberId: generateMemberId(),
  memberStatus: "active",
  joinedYear: new Date().getFullYear(),
};

const USER_KEY = "@cie_user";

const UserContext = createContext<UserContextValue | null>(null);

function makeInitials(name: string) {
  const parts = name.trim().split(" ");
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [user, setUserState] = useState<CIEUser>(DEFAULT_USER);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem(USER_KEY).then((raw) => {
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as Partial<CIEUser>;
          setUserState({
            ...DEFAULT_USER,
            ...parsed,
            memberId:     parsed.memberId     ?? generateMemberId(),
            memberStatus: parsed.memberStatus ?? "active",
            joinedYear:   parsed.joinedYear   ?? new Date().getFullYear(),
          });
        } catch {}
      }
      setIsLoading(false);
    });
  }, []);

  const setUser = useCallback((updates: Partial<CIEUser>) => {
    setUserState((prev) => {
      const next = { ...prev, ...updates };
      if (updates.name && !updates.initials) {
        next.initials = makeInitials(updates.name);
      }
      AsyncStorage.setItem(USER_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const value: UserContextValue = {
    user,
    setUser,
    isAdmin: user.role === "admin",
    isLead: user.role === "lead",
    isMember: user.role === "member",
    isLoading,
  };

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>;
}

export function useUser() {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error("useUser must be used inside UserProvider");
  return ctx;
}
