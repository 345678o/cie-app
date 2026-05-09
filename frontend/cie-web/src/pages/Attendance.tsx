import { useState } from "react";
import {
  useListAttendance,
  useMarkGeneralAttendance,
  useMarkMicroprojectAttendance,
  useGetTodayAttendance,
  useGetAttendanceSummary,
  useGetMe,
  useListUsers,
  getListAttendanceQueryKey,
  getGetTodayAttendanceQueryKey,
  getGetAttendanceSummaryQueryKey,
  ATTENDANCE_SECTIONS,
  ATTENDANCE_ROLES,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2, Clock, CalendarCheck, Loader2, Users,
  TrendingUp, AlertCircle, Layers, ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { format, parseISO } from "date-fns";

// ─── Constants ────────────────────────────────────────────────────────────────

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  present: { label: "Present", color: "bg-green-100 text-green-800 border-green-200",  icon: CheckCircle2 },
  late:    { label: "Late",    color: "bg-yellow-100 text-yellow-800 border-yellow-200", icon: Clock },
  absent:  { label: "Absent",  color: "bg-red-100 text-red-800 border-red-200",         icon: AlertCircle },
};

// ─── Sub-components ───────────────────────────────────────────────────────────

function SummaryCard({
  label, value, color, icon: Icon,
}: { label: string; value: number; color: string; icon: React.ElementType }) {
  return (
    <Card>
      <CardContent className="pt-5">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-2xl font-bold">{value}</div>
            <div className="text-sm text-muted-foreground mt-0.5">{label}</div>
          </div>
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${color}`}>
            <Icon size={20} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── General Attendance Tab ───────────────────────────────────────────────────

function GeneralTab({
  me, canViewAll, users,
}: {
  me: any;
  canViewAll: boolean;
  users: any[] | undefined;
}) {
  const today = new Date().toISOString().split("T")[0];
  const currentMonth = today.slice(0, 7);
  const [month, setMonth] = useState(currentMonth);
  const [memberFilter, setMemberFilter] = useState<string>("all");

  const { data: todayData, isLoading: todayLoading } = useGetTodayAttendance();
  const { data: summary, isLoading: summaryLoading } = useGetAttendanceSummary({ month, type: "general" });
  const { data: records, isLoading: listLoading } = useListAttendance({
    month,
    type: "general",
    ...(memberFilter !== "all" ? { userId: Number(memberFilter) } : {}),
  });
  const { mutate: markGeneral, isPending: marking } = useMarkGeneralAttendance();
  const qc = useQueryClient();
  const { toast } = useToast();

  const todayRecord = todayData?.general ?? null;

  function handleMark() {
    markGeneral(undefined, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getGetTodayAttendanceQueryKey() });
        qc.invalidateQueries({ queryKey: getGetAttendanceSummaryQueryKey({ month, type: "general" }) });
        qc.invalidateQueries({ queryKey: getListAttendanceQueryKey({ month, type: "general" }) });
        toast({ title: "✅ Attendance marked", description: "General attendance recorded for today." });
      },
      onError: () => {
        toast({
          title: "Already marked",
          description: "You have already marked general attendance today.",
          variant: "destructive",
        });
      },
    });
  }

  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    return d.toISOString().slice(0, 7);
  });

  return (
    <div className="space-y-5">
      {/* Mark card */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="pt-5 pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex items-center gap-3 flex-1">
              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                <CalendarCheck size={20} className="text-primary" />
              </div>
              <div>
                <div className="font-semibold">Today's General Attendance</div>
                {todayLoading ? (
                  <div className="text-sm text-muted-foreground">Checking...</div>
                ) : todayRecord ? (
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${STATUS_CONFIG[todayRecord.status]?.color}`}>
                      {STATUS_CONFIG[todayRecord.status]?.label}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Marked at {format(parseISO(todayRecord.markedAt), "h:mm a")}
                    </span>
                  </div>
                ) : (
                  <div className="text-sm text-muted-foreground">Not marked yet</div>
                )}
              </div>
            </div>
            {!todayRecord && !todayLoading && (
              <Button onClick={handleMark} disabled={marking} size="sm">
                {marking
                  ? <Loader2 size={14} className="mr-1.5 animate-spin" />
                  : <CheckCircle2 size={14} className="mr-1.5" />}
                Mark Present
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Summary */}
      {summaryLoading ? (
        <div className="flex items-center justify-center h-20">
          <Loader2 className="animate-spin text-muted-foreground" size={24} />
        </div>
      ) : summary ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <SummaryCard label="Present"      value={summary.present} color="bg-green-100 text-green-600"   icon={CheckCircle2} />
          <SummaryCard label="Late"         value={summary.late}    color="bg-yellow-100 text-yellow-600" icon={Clock} />
          <SummaryCard label="Absent"       value={summary.absent}  color="bg-red-100 text-red-600"       icon={AlertCircle} />
          <SummaryCard label="Total Marked" value={summary.total}   color="bg-indigo-100 text-indigo-600" icon={TrendingUp} />
        </div>
      ) : null}

      {/* Records */}
      <AttendanceRecordsTable
        records={records}
        isLoading={listLoading}
        canViewAll={canViewAll}
        users={users}
        month={month}
        setMonth={setMonth}
        memberFilter={memberFilter}
        setMemberFilter={setMemberFilter}
        months={months}
        showTypeColumn={false}
      />
    </div>
  );
}

// ─── Microproject Attendance Tab ──────────────────────────────────────────────

function MicroprojectTab({
  me, canViewAll, users, isMicroprojectMember,
}: {
  me: any;
  canViewAll: boolean;
  users: any[] | undefined;
  isMicroprojectMember: boolean;
}) {
  const today = new Date().toISOString().split("T")[0];
  const currentMonth = today.slice(0, 7);
  const [month, setMonth] = useState(currentMonth);
  const [memberFilter, setMemberFilter] = useState<string>("all");
  const [sectionFilter, setSectionFilter] = useState<string>("all");
  const [roleFilter, setRoleFilter] = useState<string>("all");

  // Form state
  const [section, setSection] = useState<string>("");
  const [role, setRole] = useState<string>("");

  const { data: todayData, isLoading: todayLoading } = useGetTodayAttendance();
  const { data: summary, isLoading: summaryLoading } = useGetAttendanceSummary({ month, type: "microproject" });
  const { data: records, isLoading: listLoading } = useListAttendance({
    month,
    type: "microproject",
    ...(memberFilter !== "all" ? { userId: Number(memberFilter) } : {}),
    ...(sectionFilter !== "all" ? { section: sectionFilter } : {}),
    ...(roleFilter !== "all" ? { role: roleFilter } : {}),
  });
  const { mutate: markMicroproject, isPending: marking } = useMarkMicroprojectAttendance();
  const qc = useQueryClient();
  const { toast } = useToast();

  const todayRecord = todayData?.microproject ?? null;

  function handleMark() {
    if (!section) {
      toast({ title: "Section required", description: "Please select a section.", variant: "destructive" });
      return;
    }
    if (!role) {
      toast({ title: "Role required", description: "Please select a role.", variant: "destructive" });
      return;
    }
    markMicroproject(
      { data: { section, role } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getGetTodayAttendanceQueryKey() });
          qc.invalidateQueries({ queryKey: getGetAttendanceSummaryQueryKey({ month, type: "microproject" }) });
          qc.invalidateQueries({ queryKey: getListAttendanceQueryKey({ month, type: "microproject" }) });
          toast({ title: "✅ Attendance marked", description: `Microproject attendance recorded — ${section}, ${role}.` });
          setSection("");
          setRole("");
        },
        onError: (e: any) => {
          const msg = e?.message ?? "";
          if (msg.includes("409") || msg.toLowerCase().includes("already")) {
            toast({ title: "Already marked", description: "You have already marked microproject attendance today.", variant: "destructive" });
          } else if (msg.includes("403")) {
            toast({ title: "Not authorized", description: "You are not a member of the Microprojects vertical.", variant: "destructive" });
          } else {
            toast({ title: "Error", description: "Failed to mark attendance. Please try again.", variant: "destructive" });
          }
        },
      },
    );
  }

  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    return d.toISOString().slice(0, 7);
  });

  if (!isMicroprojectMember && !canViewAll) {
    return (
      <Card className="border-dashed">
        <CardContent className="pt-10 pb-10 text-center">
          <Layers size={36} className="mx-auto mb-3 text-muted-foreground opacity-40" />
          <p className="font-medium text-muted-foreground">Microproject attendance is only available to members of the Microprojects vertical.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      {/* Mark card — only for microproject members */}
      {isMicroprojectMember && (
        <Card className="border-violet-200 bg-violet-50/50">
          <CardContent className="pt-5 pb-5">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-violet-100 flex items-center justify-center">
                <Layers size={20} className="text-violet-600" />
              </div>
              <div>
                <div className="font-semibold">Today's Microproject Attendance</div>
                {todayLoading ? (
                  <div className="text-sm text-muted-foreground">Checking...</div>
                ) : todayRecord ? (
                  <div className="flex flex-wrap items-center gap-2 mt-0.5">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border bg-green-100 text-green-800 border-green-200">
                      Present
                    </span>
                    <span className="text-xs text-muted-foreground">{todayRecord.section} · {todayRecord.role}</span>
                    <span className="text-xs text-muted-foreground">
                      at {format(parseISO(todayRecord.markedAt), "h:mm a")}
                    </span>
                  </div>
                ) : (
                  <div className="text-sm text-muted-foreground">Not marked yet</div>
                )}
              </div>
            </div>

            {!todayRecord && !todayLoading && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Section *</label>
                  <Select value={section} onValueChange={setSection}>
                    <SelectTrigger className="h-9">
                      <SelectValue placeholder="Select section" />
                    </SelectTrigger>
                    <SelectContent>
                      {ATTENDANCE_SECTIONS.map((s) => (
                        <SelectItem key={s} value={s}>{s}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Role *</label>
                  <Select value={role} onValueChange={setRole}>
                    <SelectTrigger className="h-9">
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent>
                      {ATTENDANCE_ROLES.map((r) => (
                        <SelectItem key={r} value={r}>{r}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button
                  onClick={handleMark}
                  disabled={marking || !section || !role}
                  className="bg-violet-600 hover:bg-violet-700 h-9"
                >
                  {marking
                    ? <Loader2 size={14} className="mr-1.5 animate-spin" />
                    : <CheckCircle2 size={14} className="mr-1.5" />}
                  Mark Attendance
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Summary */}
      {summaryLoading ? (
        <div className="flex items-center justify-center h-20">
          <Loader2 className="animate-spin text-muted-foreground" size={24} />
        </div>
      ) : summary ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <SummaryCard label="Present"      value={summary.present} color="bg-green-100 text-green-600"   icon={CheckCircle2} />
          <SummaryCard label="Late"         value={summary.late}    color="bg-yellow-100 text-yellow-600" icon={Clock} />
          <SummaryCard label="Absent"       value={summary.absent}  color="bg-red-100 text-red-600"       icon={AlertCircle} />
          <SummaryCard label="Total Marked" value={summary.total}   color="bg-violet-100 text-violet-600" icon={TrendingUp} />
        </div>
      ) : null}

      {/* Records with extra filters */}
      <AttendanceRecordsTable
        records={records}
        isLoading={listLoading}
        canViewAll={canViewAll}
        users={users}
        month={month}
        setMonth={setMonth}
        memberFilter={memberFilter}
        setMemberFilter={setMemberFilter}
        months={months}
        showTypeColumn={false}
        extraFilters={
          canViewAll ? (
            <>
              <Select value={sectionFilter} onValueChange={setSectionFilter}>
                <SelectTrigger className="w-36 h-8 text-xs">
                  <SelectValue placeholder="All sections" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Sections</SelectItem>
                  {ATTENDANCE_SECTIONS.map((s) => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger className="w-44 h-8 text-xs">
                  <SelectValue placeholder="All roles" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Roles</SelectItem>
                  {ATTENDANCE_ROLES.map((r) => (
                    <SelectItem key={r} value={r}>{r}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </>
          ) : undefined
        }
        showMicroprojectColumns
      />
    </div>
  );
}

// ─── Shared Records Table ─────────────────────────────────────────────────────

function AttendanceRecordsTable({
  records, isLoading, canViewAll, users,
  month, setMonth, memberFilter, setMemberFilter,
  months, showTypeColumn, extraFilters, showMicroprojectColumns,
}: {
  records: any[] | undefined;
  isLoading: boolean;
  canViewAll: boolean;
  users: any[] | undefined;
  month: string;
  setMonth: (v: string) => void;
  memberFilter: string;
  setMemberFilter: (v: string) => void;
  months: string[];
  showTypeColumn: boolean;
  extraFilters?: React.ReactNode;
  showMicroprojectColumns?: boolean;
}) {
  const filteredRecords = records ?? [];

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Users size={16} className="text-primary" /> Attendance Records
          </CardTitle>
          <div className="flex gap-2 flex-wrap">
            <Select value={month} onValueChange={setMonth}>
              <SelectTrigger className="w-36 h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {months.map((m) => (
                  <SelectItem key={m} value={m}>{format(parseISO(`${m}-01`), "MMMM yyyy")}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {canViewAll && (
              <Select value={memberFilter} onValueChange={setMemberFilter}>
                <SelectTrigger className="w-40 h-8 text-xs">
                  <SelectValue placeholder="All members" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Members</SelectItem>
                  {users?.map((u) => (
                    <SelectItem key={u.id} value={String(u.id)}>{u.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {extraFilters}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center h-32">
            <Loader2 className="animate-spin text-muted-foreground" size={24} />
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="text-center py-10 text-muted-foreground">
            <CalendarCheck size={36} className="mx-auto mb-2 opacity-30" />
            <p className="text-sm">No attendance records for this period.</p>
          </div>
        ) : (
          <div className="space-y-1 max-h-96 overflow-y-auto">
            {filteredRecords
              .slice()
              .sort((a, b) => b.date.localeCompare(a.date))
              .map((r) => {
                const sc = STATUS_CONFIG[r.status] ?? STATUS_CONFIG.present;
                const StatusIcon = sc.icon;
                return (
                  <div
                    key={r.id}
                    className="flex items-center justify-between py-2.5 px-3 rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <StatusIcon
                        size={15}
                        className={
                          r.status === "present" ? "text-green-600"
                          : r.status === "late" ? "text-yellow-600"
                          : "text-red-600"
                        }
                      />
                      <div>
                        <div className="text-sm font-medium">
                          {format(parseISO(r.date), "EEEE, MMM d")}
                        </div>
                        {canViewAll && r.userName && (
                          <div className="text-xs text-muted-foreground">{r.userName}</div>
                        )}
                        {showMicroprojectColumns && r.section && (
                          <div className="text-xs text-muted-foreground">
                            {r.section} · {r.role}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${sc.color}`}>
                        {sc.label}
                      </span>
                      <span className="text-xs text-muted-foreground hidden sm:block">
                        {format(parseISO(r.markedAt), "h:mm a")}
                      </span>
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function Attendance() {
  const [activeTab, setActiveTab] = useState<"general" | "microproject">("general");

  const { data: me } = useGetMe();
  const { data: users } = useListUsers({});
  const { data: todayData } = useGetTodayAttendance();

  const isAdmin = me?.role === "admin";
  const isLead = me?.role === "lead";
  const canViewAll = isAdmin || isLead;
  const isMicroprojectMember = todayData?.isMicroprojectMember ?? false;

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">Attendance</h1>
        <p className="text-muted-foreground text-sm mt-1">
          {format(new Date(), "EEEE, MMMM d, yyyy")}
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-muted rounded-lg w-fit">
        <button
          onClick={() => setActiveTab("general")}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
            activeTab === "general"
              ? "bg-background shadow-sm text-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <span className="flex items-center gap-2">
            <CalendarCheck size={15} />
            General Council
          </span>
        </button>
        <button
          onClick={() => setActiveTab("microproject")}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
            activeTab === "microproject"
              ? "bg-background shadow-sm text-foreground"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          <span className="flex items-center gap-2">
            <Layers size={15} />
            Microproject
            {isMicroprojectMember && (
              <span className="w-2 h-2 rounded-full bg-violet-500 inline-block" />
            )}
          </span>
        </button>
      </div>

      {/* Tab content */}
      {activeTab === "general" ? (
        <GeneralTab me={me} canViewAll={canViewAll} users={users} />
      ) : (
        <MicroprojectTab
          me={me}
          canViewAll={canViewAll}
          users={users}
          isMicroprojectMember={isMicroprojectMember}
        />
      )}
    </div>
  );
}
