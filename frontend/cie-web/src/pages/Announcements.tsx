import { useState } from "react";
import {
  useListAnnouncements, useCreateAnnouncement, useDeleteAnnouncement,
  useGetMe, getListAnnouncementsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, Loader2, Megaphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { formatDistanceToNow } from "date-fns";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

export default function Announcements() {
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ title: "", content: "" });
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const { data: me } = useGetMe();
  const { data: announcements, isLoading } = useListAnnouncements({});
  const { mutate: create, isPending: creating } = useCreateAnnouncement();
  const { mutate: remove, isPending: removing } = useDeleteAnnouncement();
  const qc = useQueryClient();

  const isAdmin = me?.role === "admin";

  function handleCreate() {
    create(
      { data: { title: form.title, content: form.content } },
      {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListAnnouncementsQueryKey({}) });
          setShowCreate(false);
          setForm({ title: "", content: "" });
        },
      },
    );
  }

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Announcements</h1>
          <p className="text-muted-foreground text-sm mt-1">Updates from CIE leadership</p>
        </div>
        {isAdmin && (
          <Button onClick={() => setShowCreate(true)}>
            <Plus size={16} className="mr-2" /> Post Announcement
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-40">
          <Loader2 className="animate-spin text-muted-foreground" size={28} />
        </div>
      ) : (announcements?.length ?? 0) === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <Megaphone size={40} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium">No announcements yet</p>
          {isAdmin && <p className="text-sm mt-1">Post your first announcement above.</p>}
        </div>
      ) : (
        <div className="space-y-4">
          {announcements?.map((a) => (
            <Card key={a.id}>
              <CardContent className="pt-5 pb-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-base">{a.title}</h3>
                    <p className="text-sm text-muted-foreground mt-1 whitespace-pre-line">{a.content}</p>
                    <div className="flex items-center gap-2 mt-3 text-xs text-muted-foreground">
                      <div className="w-5 h-5 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xs font-bold">
                        {a.authorName[0]}
                      </div>
                      <span>{a.authorName}</span>
                      <span>&middot;</span>
                      <span>{formatDistanceToNow(new Date(a.createdAt), { addSuffix: true })}</span>
                    </div>
                  </div>
                  {isAdmin && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-muted-foreground hover:text-destructive flex-shrink-0"
                      onClick={() => setDeleteId(a.id)}
                    >
                      <Trash2 size={15} />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Post Announcement</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>Title *</Label>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Announcement title" />
            </div>
            <div className="space-y-1.5">
              <Label>Content *</Label>
              <Textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} placeholder="Write your announcement..." rows={5} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreate(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={!form.title || !form.content || creating}>
              {creating && <Loader2 size={14} className="mr-2 animate-spin" />} Post
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteId !== null} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Announcement</AlertDialogTitle>
            <AlertDialogDescription>This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground"
              onClick={() => remove({ announcementId: deleteId! }, { onSuccess: () => { qc.invalidateQueries({ queryKey: getListAnnouncementsQueryKey({}) }); setDeleteId(null); } })}
            >
              {removing ? <Loader2 size={14} className="mr-2 animate-spin" /> : null} Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
