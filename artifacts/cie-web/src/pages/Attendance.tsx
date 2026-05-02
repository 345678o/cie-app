import { useState } from "react";
import {
  useListAttendance,
  useMarkAttendance,
  useGetTodayAttendance,
  useGetAttendanceSummary,
  useGetMe,
  useListUsers,
  getListAttendanceQueryKey,
  getGetTodayAttendanceQueryKey,
  getGetAttendanceSummaryQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Clock, CalendarCheck, Loader2, Users, TrendingUp, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { format, parseISO } from "date-fns";

const statusConfig: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  present: { label: "Present", color: "bg-green-100 text-green-800 border-green-200", icon: CheckCircle2 },
  late:    { label: "Late",    color: "bg-yellow-100 text-yellow-800 border-yellow-200", icon: Clock },
  absent:  { label: "Absent",  color: "bg-red-100 text-red-800 border-red-200", icon: AlertCircle },
};

function SummaryCard({ label, value, color, icon: Icon }: { label: string; value: number; color: string; icon: React.ElementType }) {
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

export default function Attendance() {
  const today = new Date().toISOString().split("T")[0];
  const currentMonth = today.slice(0, 7);
  const [month, setMonth] = useState(currentMonth);
  const [memberFilter, setMemberFilter] = useState<string>("all");

  const { data: me } = useGetMe();
  const { data: users } = useListUsers({});
  const { data: todayRecord, isLoading: todayLoading } = useGetTodayAttendance();
  const { data: summary, isLoading: summaryLoading } = useGetAttendanceSummary({ month });
  const { data: records, isLoading: listLoading } = useListAttendance({
    month,
    ...(memberFilter !== "all" ? { userId: Number(memberFilter) } : {}),
  });
  const { mutate: mark, isPending: marking } = useMarkAttendance();
  const qc = useQueryClient();
  const { toast } = useToast();

  const isAdmin = me?.role === "admin";
  const isLead = me?.role === "lead";
  const canViewAll = isAdmin || isLead;

  function handleMark(status: "present" | "late") {
    mark(
      { data: { status } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getGetTodayAttendanceQueryKey() });
          qc.invalidateQueries({ queryKey: getGetAttendanceSummaryQueryKey({ month }) });
          qc.invalidateQueries({ queryKey: getListAttendanceQueryKey({ month }) });
          toast({ title: "Attendance marked", description: `Marked as ${status} for today.` });
        },
        onError: (e: any) => {
          toast({ title: "Already marked", description: "You have already marked attendance today.", variant: "destructive" });
        },
      },
    );
  }

  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    return d.toISOString().slice(0, 7);
  });

  const filteredRecords = records ?? [];

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Attendance</h1>
        <p className="text-muted-foreground text-sm mt-1">
          {format(new Date(), "EEEE, MMMM d, yyyy")}
        </p>
      </div>

      {/* Mark Attendance Card */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="pt-5 pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex items-center gap-3 flex-1">
              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                <CalendarCheck size={20} className="text-primary" />
              </div>
              <div>
                <div className="font-semibold">Today's Attendance</div>
                {todayLoading ? (
                  <div className="text-sm text-muted-foreground">Checking...</div>
                ) : todayRecord ? (
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${statusConfig[todayRecord.status]?.color}`}>
                      {statusConfig[todayRecord.status]?.label}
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
              <div className="flex gap-2 flex-shrink-0">
                <Button onClick={() => handleMark("present")} disabled={marking} size="sm">
                  {marking && <Loader2 size={14} className="mr-1.5 animate-spin" />}
                  <CheckCircle2 size={14} className="mr-1.5" /> Mark Present
                </Button>
                <Button onClick={() => handleMark("late")} disabled={marking} variant="outline" size="sm">
                  <Clock size={14} className="mr-1.5" /> Mark Late
                </Button>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Summary Stats */}
      {summaryLoading ? (
        <div className="flex items-center justify-center h-20"><Loader2 className="animate-spin text-muted-foreground" size={24} /></div>
      ) : summary ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <SummaryCard label="Present" value={summary.present} color="bg-green-100 text-green-600" icon={CheckCircle2} />
          <SummaryCard label="Late" value={summary.late} color="bg-yellow-100 text-yellow-600" icon={Clock} />
          <SummaryCard label="Absent" value={summary.absent} color="bg-red-100 text-red-600" icon={AlertCircle} />
          <SummaryCard label="Total Marked" value={summary.total} color="bg-indigo-100 text-indigo-600" icon={TrendingUp} />
        </div>
      ) : null}

      {/* Records Table */}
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
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {listLoading ? (
            <div className="flex items-center justify-center h-32"><Loader2 className="animate-spin text-muted-foreground" size={24} /></div>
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
                  const sc = statusConfig[r.status] ?? statusConfig.present;
                  const StatusIcon = sc.icon;
                  return (
                    <div key={r.id} className="flex items-center justify-between py-2.5 px-3 rounded-lg hover:bg-muted/50 transition-colors">
                      <div className="flex items-center gap-3">
                        <StatusIcon size={15} className={r.status === "present" ? "text-green-600" : r.status === "late" ? "text-yellow-600" : "text-red-600"} />
                        <div>
                          <div className="text-sm font-medium">
                            {format(parseISO(r.date), "EEEE, MMM d")}
                          </div>
                          {canViewAll && r.userName && (
                            <div className="text-xs text-muted-foreground">{r.userName}</div>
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
    </div>
  );
}
