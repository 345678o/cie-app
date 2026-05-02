import { useState } from "react";
import {
  useListUsers, useUpdateUser, useGetMe, useListDepartments, useListVerticals,
  useGetUserVerticals, useAssignUserToVertical, useRemoveUserFromVertical,
  getListUsersQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Search, Loader2, Users, Building2, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";

function RoleBadge({ role }: { role: string }) {
  const colors: Record<string, string> = {
    admin: "bg-purple-100 text-purple-800 border-purple-200",
    lead: "bg-blue-100 text-blue-800 border-blue-200",
    member: "bg-gray-100 text-gray-700 border-gray-200",
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border capitalize ${colors[role] ?? colors.member}`}>
      {role}
    </span>
  );
}

export default function Members() {
  const [search, setSearch] = useState("");
  const [editingUser, setEditingUser] = useState<number | null>(null);
  const [form, setForm] = useState({ role: "", departmentId: "" });

  const { data: me } = useGetMe();
  const { data: users, isLoading } = useListUsers({});
  const { data: departments } = useListDepartments();
  const { data: verticals } = useListVerticals();
  const { mutate: updateUser, isPending: updating } = useUpdateUser();
  const qc = useQueryClient();

  const isAdmin = me?.role === "admin";

  const filtered = users?.filter((u) =>
    !search || u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase())
  ) ?? [];

  function openEdit(u: { id: number; role: string; departmentId?: number | null }) {
    setForm({ role: u.role, departmentId: u.departmentId ? String(u.departmentId) : "" });
    setEditingUser(u.id);
  }

  function handleUpdate() {
    if (editingUser === null) return;
    updateUser(
      { userId: editingUser, data: { role: form.role as "admin" | "lead" | "member", departmentId: form.departmentId ? Number(form.departmentId) : null } },
      { onSuccess: () => { qc.invalidateQueries({ queryKey: getListUsersQueryKey({}) }); setEditingUser(null); } },
    );
  }

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Members</h1>
          <p className="text-muted-foreground text-sm mt-1">{users?.length ?? 0} council members</p>
        </div>
      </div>

      <div className="relative max-w-md">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search members..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-40"><Loader2 className="animate-spin text-muted-foreground" size={28} /></div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <Users size={40} className="mx-auto mb-3 opacity-30" />
          <p>No members found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((user) => (
            <Card key={user.id} className="hover:border-primary/30 transition-colors">
              <CardContent className="py-4 px-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm flex-shrink-0">
                    {user.name[0].toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm">{user.name}</span>
                      <RoleBadge role={user.role} />
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5 truncate">{user.email}</div>
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                      {user.departmentName && (
                        <span className="flex items-center gap-1"><Building2 size={11} /> {user.departmentName}</span>
                      )}
                    </div>
                  </div>
                  {isAdmin && user.id !== me?.id && (
                    <Button variant="outline" size="sm" className="flex-shrink-0 text-xs h-7" onClick={() => openEdit(user)}>
                      Edit
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={editingUser !== null} onOpenChange={(o) => !o && setEditingUser(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Edit Member</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Role</Label>
              <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="lead">Lead</SelectItem>
                  <SelectItem value="member">Member</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Department</Label>
              <Select value={form.departmentId} onValueChange={(v) => setForm({ ...form, departmentId: v })}>
                <SelectTrigger><SelectValue placeholder="Select department..." /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No department</SelectItem>
                  {departments?.map((d) => <SelectItem key={d.id} value={String(d.id)}>{d.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingUser(null)}>Cancel</Button>
            <Button onClick={handleUpdate} disabled={updating}>
              {updating && <Loader2 size={14} className="mr-2 animate-spin" />} Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
