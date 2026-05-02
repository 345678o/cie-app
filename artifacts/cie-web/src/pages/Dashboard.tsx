import {
  useGetDashboardSummary, useGetActivityFeed, useListNotifications,
  useMarkAllNotificationsRead, getListNotificationsQueryKey, useGetMe
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Clock, Loader2, TrendingUp, Bell, Megaphone, Layers, BarChart3 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow } from "date-fns";

function StatCard({ label, value, icon: Icon, color }: { label: string; value: number; icon: React.ElementType; color: string }) {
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

export default function Dashboard() {
  const { data: summary, isLoading } = useGetDashboardSummary();
  const { data: activity } = useGetActivityFeed({ limit: 8 });
  const { data: notifications } = useListNotifications();
  const { data: me } = useGetMe();
  const { mutate: markAllRead } = useMarkAllNotificationsRead();
  const qc = useQueryClient();

  const unreadNotifs = notifications?.filter((n) => !n.read) ?? [];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-muted-foreground" size={32} />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold">Welcome back, {me?.name?.split(" ")[0] ?? "there"}</h1>
        <p className="text-muted-foreground text-sm mt-1">Here's what's happening in your workspace today.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <StatCard label="Total Tasks" value={summary?.totalTasks ?? 0} icon={BarChart3} color="bg-indigo-100 text-indigo-600" />
        <StatCard label="Pending" value={summary?.pendingTasks ?? 0} icon={Clock} color="bg-yellow-100 text-yellow-600" />
        <StatCard label="In Progress" value={summary?.inProgressTasks ?? 0} icon={Loader2} color="bg-orange-100 text-orange-600" />
        <StatCard label="Completed" value={summary?.completedTasks ?? 0} icon={CheckCircle2} color="bg-green-100 text-green-600" />
        <StatCard label="Approved" value={summary?.approvedTasks ?? 0} icon={TrendingUp} color="bg-emerald-100 text-emerald-600" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* My Verticals */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Layers size={16} className="text-primary" /> My Verticals
            </CardTitle>
          </CardHeader>
          <CardContent>
            {(summary?.myVerticals?.length ?? 0) === 0 ? (
              <p className="text-sm text-muted-foreground">Not assigned to any verticals yet.</p>
            ) : (
              <div className="space-y-2">
                {summary?.myVerticals?.map((v) => (
                  <div key={v.id} className="flex items-center justify-between py-1.5 border-b border-border last:border-0">
                    <span className="text-sm font-medium">{v.name}</span>
                    <Badge variant="secondary">{v.memberCount} members</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Announcements */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Megaphone size={16} className="text-primary" /> Recent Announcements
            </CardTitle>
          </CardHeader>
          <CardContent>
            {(summary?.recentAnnouncements?.length ?? 0) === 0 ? (
              <p className="text-sm text-muted-foreground">No announcements yet.</p>
            ) : (
              <div className="space-y-3">
                {summary?.recentAnnouncements?.map((a) => (
                  <div key={a.id} className="space-y-0.5 pb-3 border-b border-border last:border-0">
                    <div className="font-medium text-sm">{a.title}</div>
                    <div className="text-xs text-muted-foreground">
                      {a.authorName} &middot; {formatDistanceToNow(new Date(a.createdAt), { addSuffix: true })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card>
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Bell size={16} className="text-primary" /> Notifications
              {unreadNotifs.length > 0 && (
                <Badge className="ml-1 text-xs px-1.5">{unreadNotifs.length}</Badge>
              )}
            </CardTitle>
            {unreadNotifs.length > 0 && (
              <Button
                variant="ghost" size="sm" className="text-xs h-7"
                onClick={() => markAllRead(undefined as void, { onSuccess: () => qc.invalidateQueries({ queryKey: getListNotificationsQueryKey() }) })}
              >
                Mark all read
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {(notifications?.length ?? 0) === 0 ? (
              <p className="text-sm text-muted-foreground">You're all caught up.</p>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {notifications?.slice(0, 6).map((n) => (
                  <div key={n.id} className={`p-2.5 rounded-lg text-sm ${n.read ? "opacity-60" : "bg-primary/5 border border-primary/10"}`}>
                    <div className="font-medium">{n.title}</div>
                    <div className="text-xs text-muted-foreground mt-0.5">{n.message}</div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Activity Feed */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          {(activity?.length ?? 0) === 0 ? (
            <p className="text-sm text-muted-foreground">No activity yet.</p>
          ) : (
            <div className="space-y-3">
              {activity?.map((item) => (
                <div key={item.id} className="flex items-start gap-3">
                  <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold flex-shrink-0 mt-0.5">
                    {item.actorName[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm">{item.description}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
