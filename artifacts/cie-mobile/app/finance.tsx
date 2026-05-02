import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  FlatList,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { HamburgerButton } from "@/components/HamburgerButton";
import { useColors } from "@/hooks/useColors";

type TxType = "income" | "expense";
type TxCategory = "Sponsorship" | "Events" | "Operations" | "Equipment" | "Marketing" | "Stipend";

interface Transaction {
  id: string;
  title: string;
  category: TxCategory;
  amount: number;
  type: TxType;
  date: string;
  dept: string;
}

const CAT_ICONS: Record<TxCategory, React.ComponentProps<typeof Feather>["name"]> = {
  Sponsorship: "briefcase",
  Events:      "calendar",
  Operations:  "settings",
  Equipment:   "tool",
  Marketing:   "trending-up",
  Stipend:     "user",
};

const TRANSACTIONS: Transaction[] = [
  { id: "1",  title: "Tech Fest Sponsorship",      category: "Sponsorship", amount: 25000, type: "income",  date: "2025-04-28", dept: "Core & Events" },
  { id: "2",  title: "Q2 Hackathon Venue Booking", category: "Events",      amount: 8500,  type: "expense", date: "2025-04-25", dept: "Core & Events" },
  { id: "3",  title: "Design Software Licenses",   category: "Equipment",   amount: 3200,  type: "expense", date: "2025-04-22", dept: "Graphic Design" },
  { id: "4",  title: "Industry Connect Grant",     category: "Sponsorship", amount: 15000, type: "income",  date: "2025-04-18", dept: "Operations" },
  { id: "5",  title: "Refreshments & Catering",    category: "Events",      amount: 2400,  type: "expense", date: "2025-04-15", dept: "Core & Events" },
  { id: "6",  title: "Social Media Promotion",     category: "Marketing",   amount: 1800,  type: "expense", date: "2025-04-12", dept: "Promotions" },
  { id: "7",  title: "Annual Membership Dues",     category: "Operations",  amount: 12000, type: "income",  date: "2025-04-10", dept: "Operations" },
  { id: "8",  title: "Core Team Stipends",         category: "Stipend",     amount: 6000,  type: "expense", date: "2025-04-05", dept: "Operations" },
  { id: "9",  title: "Photography Equipment",      category: "Equipment",   amount: 4500,  type: "expense", date: "2025-04-02", dept: "Photography" },
  { id: "10", title: "Workshop Registration Fees", category: "Events",      amount: 9800,  type: "income",  date: "2025-03-28", dept: "Core & Events" },
];

const DEPT_BUDGETS = [
  { dept: "Technical",      allocated: 15000, spent: 9200 },
  { dept: "Graphic Design", allocated: 8000,  spent: 5100 },
  { dept: "Core & Events",  allocated: 20000, spent: 16300 },
  { dept: "Promotions",     allocated: 6000,  spent: 3200 },
  { dept: "Photography",    allocated: 7000,  spent: 4500 },
  { dept: "Operations",     allocated: 12000, spent: 7800 },
];

function fmt(n: number) {
  return "₹" + n.toLocaleString("en-IN");
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export default function FinanceScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;
  const [tab, setTab] = useState<"overview" | "transactions" | "budget">("overview");

  const totalIncome  = TRANSACTIONS.filter((t) => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const totalExpense = TRANSACTIONS.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount, 0);
  const balance = totalIncome - totalExpense;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 12, borderBottomColor: colors.border }]}>
        <View style={styles.titleRow}>
          <HamburgerButton />
          <Text style={[styles.title, { color: colors.foreground }]}>Finance</Text>
        </View>
        <View style={[styles.adminBadge, { backgroundColor: "#EDE9FE" }]}>
          <Feather name="shield" size={11} color="#7C3AED" />
          <Text style={[styles.adminBadgeText, { color: "#7C3AED" }]}>Admin Only</Text>
        </View>
      </View>

      {/* Balance hero */}
      <View style={[styles.hero, { backgroundColor: colors.primary }]}>
        <Text style={styles.heroLabel}>Net Balance</Text>
        <Text style={styles.heroAmount}>{fmt(balance)}</Text>
        <View style={styles.heroRow}>
          <View style={styles.heroStat}>
            <Feather name="arrow-up-circle" size={14} color="#A7F3D0" />
            <Text style={styles.heroStatLabel}>Income</Text>
            <Text style={styles.heroStatVal}>{fmt(totalIncome)}</Text>
          </View>
          <View style={[styles.heroDivider]} />
          <View style={styles.heroStat}>
            <Feather name="arrow-down-circle" size={14} color="#FECACA" />
            <Text style={styles.heroStatLabel}>Expenses</Text>
            <Text style={styles.heroStatVal}>{fmt(totalExpense)}</Text>
          </View>
        </View>
      </View>

      {/* Tabs */}
      <View style={[styles.tabRow, { borderBottomColor: colors.border }]}>
        {(["overview", "transactions", "budget"] as const).map((t) => (
          <TouchableOpacity key={t} style={styles.tab} onPress={() => setTab(t)}>
            <Text style={[styles.tabText, { color: tab === t ? colors.primary : colors.mutedForeground }]}>
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </Text>
            {tab === t && <View style={[styles.tabUnderline, { backgroundColor: colors.primary }]} />}
          </TouchableOpacity>
        ))}
      </View>

      {tab === "overview" && (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: bottomPad + 32 }} showsVerticalScrollIndicator={false}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Recent Activity</Text>
          {TRANSACTIONS.slice(0, 5).map((tx) => {
            const isIncome = tx.type === "income";
            return (
              <View key={tx.id} style={[styles.txCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={[styles.txIcon, { backgroundColor: isIncome ? colors.lowBg : colors.highBg }]}>
                  <Feather name={CAT_ICONS[tx.category]} size={16} color={isIncome ? colors.low : colors.high} />
                </View>
                <View style={styles.txInfo}>
                  <Text style={[styles.txTitle, { color: colors.foreground }]}>{tx.title}</Text>
                  <Text style={[styles.txMeta, { color: colors.mutedForeground }]}>{tx.dept} · {formatDate(tx.date)}</Text>
                </View>
                <Text style={[styles.txAmount, { color: isIncome ? colors.low : colors.high }]}>
                  {isIncome ? "+" : "−"}{fmt(tx.amount)}
                </Text>
              </View>
            );
          })}
        </ScrollView>
      )}

      {tab === "transactions" && (
        <FlatList
          data={TRANSACTIONS}
          keyExtractor={(t) => t.id}
          contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: bottomPad + 32 }}
          showsVerticalScrollIndicator={false}
          renderItem={({ item: tx }) => {
            const isIncome = tx.type === "income";
            return (
              <View style={[styles.txCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={[styles.txIcon, { backgroundColor: isIncome ? colors.lowBg : colors.highBg }]}>
                  <Feather name={CAT_ICONS[tx.category]} size={16} color={isIncome ? colors.low : colors.high} />
                </View>
                <View style={styles.txInfo}>
                  <Text style={[styles.txTitle, { color: colors.foreground }]}>{tx.title}</Text>
                  <View style={styles.txTagRow}>
                    <View style={[styles.txCatChip, { backgroundColor: colors.muted }]}>
                      <Text style={[styles.txCatText, { color: colors.mutedForeground }]}>{tx.category}</Text>
                    </View>
                    <Text style={[styles.txMeta, { color: colors.mutedForeground }]}>{formatDate(tx.date)}</Text>
                  </View>
                </View>
                <Text style={[styles.txAmount, { color: isIncome ? colors.low : colors.high }]}>
                  {isIncome ? "+" : "−"}{fmt(tx.amount)}
                </Text>
              </View>
            );
          }}
        />
      )}

      {tab === "budget" && (
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: bottomPad + 32 }} showsVerticalScrollIndicator={false}>
          {DEPT_BUDGETS.map((b) => {
            const pct = Math.round((b.spent / b.allocated) * 100);
            const over = pct > 80;
            const barColor = pct > 90 ? colors.high : pct > 70 ? colors.medium : colors.low;
            const barBg   = pct > 90 ? colors.highBg : pct > 70 ? colors.mediumBg : colors.lowBg;
            return (
              <View key={b.dept} style={[styles.budgetCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <View style={styles.budgetHeader}>
                  <Text style={[styles.budgetDept, { color: colors.foreground }]}>{b.dept}</Text>
                  <View style={[styles.budgetPctChip, { backgroundColor: barBg }]}>
                    <Text style={[styles.budgetPctText, { color: barColor }]}>{pct}%</Text>
                  </View>
                </View>
                <View style={[styles.budgetTrack, { backgroundColor: colors.muted }]}>
                  <View style={[styles.budgetFill, { width: `${Math.min(pct, 100)}%` as any, backgroundColor: barColor }]} />
                </View>
                <View style={styles.budgetAmounts}>
                  <Text style={[styles.budgetSpent, { color: colors.mutedForeground }]}>Spent: {fmt(b.spent)}</Text>
                  <Text style={[styles.budgetAlloc, { color: colors.mutedForeground }]}>Budget: {fmt(b.allocated)}</Text>
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: 20, paddingBottom: 14, borderBottomWidth: StyleSheet.hairlineWidth,
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  title: { fontSize: 22, fontFamily: "Inter_700Bold" },
  adminBadge: { flexDirection: "row", alignItems: "center", gap: 4, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5 },
  adminBadgeText: { fontSize: 11, fontFamily: "Inter_700Bold" },
  hero: { marginHorizontal: 16, marginTop: 14, marginBottom: 2, borderRadius: 20, padding: 20, gap: 4 },
  heroLabel: { color: "#C4B5FD", fontSize: 12, fontFamily: "Inter_500Medium" },
  heroAmount: { color: "#FFFFFF", fontSize: 32, fontFamily: "Inter_700Bold" },
  heroRow: { flexDirection: "row", alignItems: "center", marginTop: 8 },
  heroStat: { flex: 1, alignItems: "center", gap: 3 },
  heroStatLabel: { color: "rgba(255,255,255,0.7)", fontSize: 11, fontFamily: "Inter_400Regular" },
  heroStatVal: { color: "#FFFFFF", fontSize: 14, fontFamily: "Inter_600SemiBold" },
  heroDivider: { width: 1, height: 36, backgroundColor: "rgba(255,255,255,0.2)" },
  tabRow: { flexDirection: "row", borderBottomWidth: StyleSheet.hairlineWidth, marginTop: 8 },
  tab: { flex: 1, alignItems: "center", paddingVertical: 12 },
  tabText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  tabUnderline: { position: "absolute", bottom: 0, left: "20%", right: "20%", height: 2, borderRadius: 2 },
  sectionTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold", marginBottom: 4 },
  txCard: { flexDirection: "row", alignItems: "center", borderRadius: 14, padding: 12, borderWidth: 1, gap: 12 },
  txIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  txInfo: { flex: 1, gap: 4 },
  txTitle: { fontSize: 14, fontFamily: "Inter_500Medium" },
  txMeta: { fontSize: 11, fontFamily: "Inter_400Regular" },
  txTagRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  txCatChip: { borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  txCatText: { fontSize: 10, fontFamily: "Inter_500Medium" },
  txAmount: { fontSize: 14, fontFamily: "Inter_700Bold", flexShrink: 0 },
  budgetCard: { borderRadius: 14, padding: 14, borderWidth: 1, gap: 8 },
  budgetHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  budgetDept: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  budgetPctChip: { borderRadius: 20, paddingHorizontal: 8, paddingVertical: 3 },
  budgetPctText: { fontSize: 11, fontFamily: "Inter_700Bold" },
  budgetTrack: { height: 8, borderRadius: 4, overflow: "hidden" },
  budgetFill: { height: 8, borderRadius: 4 },
  budgetAmounts: { flexDirection: "row", justifyContent: "space-between" },
  budgetSpent: { fontSize: 12, fontFamily: "Inter_400Regular" },
  budgetAlloc: { fontSize: 12, fontFamily: "Inter_400Regular" },
});
