import { useState } from "react";
import {
  useListVerticals, useCreateVertical, useUpdateVertical, useDeleteVertical,
  useGetMe, getListVerticalsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, Loader2, Layers, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

const VERTICAL_COLORS = [
  "bg-violet-100 text-violet-600",
  "bg-blue-100 text-blue-600",
  "bg-emerald-100 text-emerald-600",
  "bg-orange-100 text-orange-600",
  "bg-pink-100 text-pink-600",
  "bg-teal-100 text-teal-600",
];

export default function Verticals() {
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [form, setForm] = useState({ name: "", description: "" });

  const { data: me } = useGetMe();
  const { data: verticals, isLoading } = useListVerticals();
  const { mutate: create, isPending: creating } = useCreateVertical();
  const { mutate: update, isPending: updating } = useUpdateVertical();
  const { mutate: remove } = useDeleteVertical();
  const qc = useQueryClient();

  const isAdmin = me?.role === "admin";

  function openCreate() { setForm({ name: "", description: "" }); setEditing(null); setShowCreate(true); }
  function openEdit(v: { id: number; name: string; description?: string | null }) {
    setForm({ name: v.name, description: v.description ?? "" });
    setEditing(v.id);
    setShowCreate(true);
  }

  function handleSave() {
    const data = { name: form.name, description: form.description || null };
    if (editing !== null) {
      update({ verticalId: editing, data }, { onSuccess: () => { qc.invalidateQueries({ queryKey: getListVerticalsQueryKey() }); setShowCreate(false); } });
    } else {
      create({ data }, { onSuccess: () => { qc.invalidateQueries({ queryKey: getListVerticalsQueryKey() }); setShowCreate(false); } });
    }
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Verticals</h1>
          <p className="text-muted-foreground text-sm mt-1">Cross-functional work streams</p>
        </div>
        {isAdmin && (
          <Button onClick={openCreate}><Plus size={16} className="mr-2" /> Add Vertical</Button>
        )}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-40"><Loader2 className="animate-spin text-muted-foreground" size={28} /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {verticals?.map((v, i) => (
            <Card key={v.id} className="hover:border-primary/40 transition-colors">
              <CardContent className="pt-5 pb-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${VERTICAL_COLORS[i % VERTICAL_COLORS.length]}`}>
                      <Layers size={18} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold truncate">{v.name}</h3>
                      {v.description && <p className="text-sm text-muted-foreground mt-0.5 line-clamp-2">{v.description}</p>}
                      <div className="flex items-center gap-1 mt-2 text-xs text-muted-foreground">
                        <Users size={12} /> {v.memberCount} members
                      </div>
                    </div>
                  </div>
                  {isAdmin && (
                    <div className="flex gap-1 flex-shrink-0 ml-2">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(v)}><Pencil size={13} /></Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:bg-destructive/10" onClick={() => setDeleteId(v.id)}><Trash2 size={13} /></Button>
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
          <DialogHeader><DialogTitle>{editing !== null ? "Edit Vertical" : "Add Vertical"}</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Name *</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Vertical name" />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={!form.name || creating || updating}>
              {(creating || updating) && <Loader2 size={14} className="mr-2 animate-spin" />}
              {editing !== null ? "Save" : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteId !== null} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Vertical</AlertDialogTitle>
            <AlertDialogDescription>This will permanently delete the vertical.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground" onClick={() => remove({ verticalId: deleteId! }, { onSuccess: () => { qc.invalidateQueries({ queryKey: getListVerticalsQueryKey() }); setDeleteId(null); } })}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
