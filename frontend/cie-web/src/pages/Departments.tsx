import { useState } from "react";
import {
  useListDepartments, useCreateDepartment, useUpdateDepartment, useDeleteDepartment,
  useGetMe, useListUsers, getListDepartmentsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, Loader2, Building2, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

type DeptForm = { name: string; description: string; leadId: string };

export default function Departments() {
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [form, setForm] = useState<DeptForm>({ name: "", description: "", leadId: "" });

  const { data: me } = useGetMe();
  const { data: departments, isLoading } = useListDepartments();
  const { data: users } = useListUsers({});
  const { mutate: create, isPending: creating } = useCreateDepartment();
  const { mutate: update, isPending: updating } = useUpdateDepartment();
  const { mutate: remove } = useDeleteDepartment();
  const qc = useQueryClient();

  const isAdmin = me?.role === "admin";

  function openCreate() { setForm({ name: "", description: "", leadId: "" }); setEditing(null); setShowCreate(true); }
  function openEdit(dept: { id: number; name: string; description?: string | null; leadId?: number | null }) {
    setForm({ name: dept.name, description: dept.description ?? "", leadId: dept.leadId ? String(dept.leadId) : "" });
    setEditing(dept.id);
    setShowCreate(true);
  }

  function handleSave() {
    const data = { name: form.name, description: form.description || null, leadId: form.leadId ? Number(form.leadId) : null };
    if (editing !== null) {
      update({ departmentId: editing, data }, { onSuccess: () => { qc.invalidateQueries({ queryKey: getListDepartmentsQueryKey() }); setShowCreate(false); } });
    } else {
      create({ data }, { onSuccess: () => { qc.invalidateQueries({ queryKey: getListDepartmentsQueryKey() }); setShowCreate(false); } });
    }
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Departments</h1>
          <p className="text-muted-foreground text-sm mt-1">7 departments in CIE</p>
        </div>
        {isAdmin && (
          <Button onClick={openCreate}><Plus size={16} className="mr-2" /> Add Department</Button>
        )}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-40"><Loader2 className="animate-spin text-muted-foreground" size={28} /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {departments?.map((dept) => (
            <Card key={dept.id} className="hover:border-primary/40 transition-colors">
              <CardContent className="pt-5 pb-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Building2 size={18} className="text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold">{dept.name}</h3>
                      {dept.description && <p className="text-sm text-muted-foreground mt-0.5">{dept.description}</p>}
                      <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><Users size={12} /> {dept.memberCount} members</span>
                        {dept.leadName && <span>Lead: {dept.leadName}</span>}
                      </div>
                    </div>
                  </div>
                  {isAdmin && (
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(dept)}><Pencil size={13} /></Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:bg-destructive/10" onClick={() => setDeleteId(dept.id)}><Trash2 size={13} /></Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editing !== null ? "Edit Department" : "Add Department"}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Name *</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Department name" />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} />
            </div>
            <div className="space-y-1.5">
              <Label>Lead</Label>
              <Select value={form.leadId} onValueChange={(v) => setForm({ ...form, leadId: v })}>
                <SelectTrigger><SelectValue placeholder="Select lead..." /></SelectTrigger>
                <SelectContent>
                  {users?.filter((u) => u.role === "lead" || u.role === "admin").map((u) => (
                    <SelectItem key={u.id} value={String(u.id)}>{u.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={!form.name || creating || updating}>
              {(creating || updating) && <Loader2 size={14} className="mr-2 animate-spin" />}
              {editing !== null ? "Save Changes" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteId !== null} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Department</AlertDialogTitle>
            <AlertDialogDescription>This will permanently delete the department.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground" onClick={() => remove({ departmentId: deleteId! }, { onSuccess: () => { qc.invalidateQueries({ queryKey: getListDepartmentsQueryKey() }); setDeleteId(null); } })}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
