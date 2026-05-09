import { useState } from "react";
import { Link } from "wouter";
import {
  useListTasks, useCreateTask, useListDepartments, useListVerticals, useListUsers, useGetMe, getListTasksQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Search, Filter, Loader2, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { formatDistanceToNow } from "date-fns";

const statusConfig: Record<string, { label: string; color: string }> = {
  pending:     { label: "Pending",     color: "bg-yellow-100 text-yellow-800 border-yellow-200" },
  accepted:    { label: "Accepted",    color: "bg-blue-100 text-blue-800 border-blue-200" },
  in_progress: { label: "In Progress", color: "bg-orange-100 text-orange-800 border-orange-200" },
  completed:   { label: "Completed",   color: "bg-green-100 text-green-800 border-green-200" },
  approved:    { label: "Approved",    color: "bg-emerald-100 text-emerald-800 border-emerald-200" },
  rejected:    { label: "Rejected",    color: "bg-red-100 text-red-800 border-red-200" },
};

const priorityConfig: Record<string, { label: string; color: string }> = {
  low:    { label: "Low",    color: "text-slate-500" },
  medium: { label: "Medium", color: "text-amber-600" },
  high:   { label: "High",   color: "text-red-600 font-semibold" },
};

export default function Tasks() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", priority: "medium", deadline: "", departmentId: "", verticalId: "", assignedToId: "" });

  const { data: me } = useGetMe();
  const { data: tasks, isLoading } = useListTasks({});
  const { data: departments } = useListDepartments();
  const { data: verticals } = useListVerticals();
  const { data: users } = useListUsers({});
  const { mutate: createTask, isPending: creating } = useCreateTask();
  const qc = useQueryClient();

  const canCreate = me?.role === "admin" || me?.role === "lead";

  const filtered = tasks?.filter((t) => {
    const matchSearch = !search || t.title.toLowerCase().includes(search.toLowerCase()) || t.description?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "all" || t.status === statusFilter;
    return matchSearch && matchStatus;
  }) ?? [];

  function handleCreate() {
    createTask(
      {
        data: {
          title: form.title,
          description: form.description || null,
          priority: form.priority as "low" | "medium" | "high",
          deadline: form.deadline || null,
          departmentId: form.departmentId ? Number(form.departmentId) : null,
          verticalId: form.verticalId ? Number(form.verticalId) : null,
          assignedToId: form.assignedToId ? Number(form.assignedToId) : null,
        },
      },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListTasksQueryKey({}) });
          setShowCreate(false);
          setForm({ title: "", description: "", priority: "medium", deadline: "", departmentId: "", verticalId: "", assignedToId: "" });
        },
      },
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Tasks</h1>
          <p className="text-muted-foreground text-sm mt-1">{filtered.length} tasks</p>
        </div>
        {canCreate && (
          <Button onClick={() => setShowCreate(true)}>
            <Plus size={16} className="mr-2" /> New Task
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search tasks..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-44">
            <Filter size={14} className="mr-2 text-muted-foreground" />
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {Object.entries(statusConfig).map(([k, v]) => (
              <SelectItem key={k} value={k}>{v.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Tasks list */}
      {isLoading ? (
        <div className="flex items-center justify-center h-40">
          <Loader2 className="animate-spin text-muted-foreground" size={28} />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <p className="font-medium">No tasks found</p>
          <p className="text-sm mt-1">
            {canCreate ? "Create your first task to get started." : "No tasks assigned to you yet."}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((task) => {
            const sc = statusConfig[task.status] ?? statusConfig.pending;
            const pc = priorityConfig[task.priority] ?? priorityConfig.medium;
            return (
              <Link key={task.id} href={`/tasks/${task.id}`}>
                <Card className="cursor-pointer hover:border-primary/40 transition-colors">
                  <CardContent className="py-4 px-5">
                    <div className="flex items-start gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-sm">{task.title}</span>
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${sc.color}`}>
                            {sc.label}
                          </span>
                          <span className={`text-xs ${pc.color}`}>{pc.label} priority</span>
                        </div>
                        {task.description && (
                          <p className="text-sm text-muted-foreground mt-1 line-clamp-1">{task.description}</p>
                        )}
                        <div className="flex items-center gap-3 mt-2 flex-wrap text-xs text-muted-foreground">
                          {task.departmentName && <span>{task.departmentName}</span>}
                          {task.verticalName && <span>• {task.verticalName}</span>}
                          {task.assignedToName && <span>• {task.assignedToName}</span>}
                          {task.deadline && <span>• Due {new Date(task.deadline).toLocaleDateString()}</span>}
                          <span>• {formatDistanceToNow(new Date(task.createdAt), { addSuffix: true })}</span>
                        </div>
                        {task.progress > 0 && (
                          <div className="mt-2 w-full bg-muted rounded-full h-1.5">
                            <div
                              className="bg-primary h-1.5 rounded-full transition-all"
                              style={{ width: `${task.progress}%` }}
                            />
                          </div>
                        )}
                      </div>
                      <ChevronRight size={16} className="text-muted-foreground flex-shrink-0 mt-1" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}

      {/* Create Task Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Create Task</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Title *</Label>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Task title" />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Task description" rows={3} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Priority</Label>
                <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Deadline</Label>
                <Input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Department</Label>
                <Select value={form.departmentId} onValueChange={(v) => setForm({ ...form, departmentId: v })}>
                  <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                  <SelectContent>
                    {departments?.map((d) => <SelectItem key={d.id} value={String(d.id)}>{d.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Vertical</Label>
                <Select value={form.verticalId} onValueChange={(v) => setForm({ ...form, verticalId: v })}>
                  <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                  <SelectContent>
                    {verticals?.map((v) => <SelectItem key={v.id} value={String(v.id)}>{v.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Assign To</Label>
              <Select value={form.assignedToId} onValueChange={(v) => setForm({ ...form, assignedToId: v })}>
                <SelectTrigger><SelectValue placeholder="Select member..." /></SelectTrigger>
                <SelectContent>
                  {users?.map((u) => <SelectItem key={u.id} value={String(u.id)}>{u.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={!form.title || creating}>
              {creating && <Loader2 size={14} className="mr-2 animate-spin" />}
              Create Task
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
