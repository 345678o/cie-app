import { useState, useEffect } from "react";
import {
  useGetMe, useUpdateMe, useListNotifications, useMarkNotificationRead,
  useMarkAllNotificationsRead, getGetMeQueryKey, getListNotificationsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useClerk } from "@clerk/react";
import { Loader2, Bell, LogOut, Save, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow } from "date-fns";

function RoleBadge({ role }: { role: string }) {
  const colors: Record<string, string> = {
    admin: "bg-purple-100 text-purple-800",
    lead: "bg-blue-100 text-blue-800",
    member: "bg-gray-100 text-gray-700",
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium capitalize ${colors[role] ?? colors.member}`}>
      {role}
    </span>
  );
}

export default function Profile() {
  const { data: me, isLoading } = useGetMe();
  const { data: notifications } = useListNotifications();
  const { mutate: updateMe, isPending: saving } = useUpdateMe();
  const { mutate: markRead } = useMarkNotificationRead();
  const { mutate: markAllRead } = useMarkAllNotificationsRead();
  const { signOut } = useClerk();
  const qc = useQueryClient();

  const [name, setName] = useState("");
  useEffect(() => { if (me) setName(me.name); }, [me]);

  function handleSave() {
    updateMe(
      { data: { name } },
      { onSuccess: () => qc.invalidateQueries({ queryKey: getGetMeQueryKey() }) },
    );
  }

  const unread = notifications?.filter((n) => !n.read) ?? [];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-muted-foreground" size={28} />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold">Profile</h1>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <User size={16} className="text-primary" /> Account
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold text-xl">
              {(me?.name ?? "U")[0].toUpperCase()}
            </div>
            <div>
              <div className="font-semibold text-lg">{me?.name}</div>
              <div className="text-sm text-muted-foreground">{me?.email}</div>
              <div className="mt-1.5 flex items-center gap-2 flex-wrap">
                <RoleBadge role={me?.role ?? "member"} />
                {me?.departmentName && (
                  <span className="text-xs text-muted-foreground">{me.departmentName}</span>
                )}
              </div>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Display Name</Label>
            <div className="flex gap-2">
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
              <Button onClick={handleSave} disabled={saving || name === me?.name || !name} size="sm">
                {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              </Button>
            </div>
          </div>
          <Button
            variant="outline"
            className="text-destructive border-destructive/30 hover:bg-destructive/10 w-full"
            onClick={() => signOut()}
          >
            <LogOut size={16} className="mr-2" /> Sign out
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Bell size={16} className="text-primary" /> Notifications
            {unread.length > 0 && <Badge className="text-xs px-1.5 ml-1">{unread.length}</Badge>}
          </CardTitle>
          {unread.length > 0 && (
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
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {notifications?.map((n) => (
                <div
                  key={n.id}
                  className={`p-3 rounded-lg text-sm cursor-pointer transition-colors ${
                    n.read ? "opacity-60 hover:opacity-80" : "bg-primary/5 border border-primary/10 hover:bg-primary/10"
                  }`}
                  onClick={() =>
                    !n.read &&
                    markRead(
                      { notificationId: n.id },
                      { onSuccess: () => qc.invalidateQueries({ queryKey: getListNotificationsQueryKey() }) },
                    )
                  }
                >
                  <div className="font-medium">{n.title}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{n.message}</div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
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
