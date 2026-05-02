import { useParams, useLocation } from "wouter";
import {
  useGetTask, useAcceptTask, useRejectTask, useCompleteTask, useApproveTask,
  useUpdateTaskProgress, useDeleteTask, useGetMe, getGetTaskQueryKey, getListTasksQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Loader2, CheckCircle, XCircle, PlayCircle, ThumbsUp, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle
} from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

const statusConfig: Record<string, { label: string; color: string }> = {
  pending:     { label: "Pending",     color: "bg-yellow-100 text-yellow-800 border-yellow-200" },
  accepted:    { label: "Accepted",    color: "bg-blue-100 text-blue-800 border-blue-200" },
  in_progress: { label: "In Progress", color: "bg-orange-100 text-orange-800 border-orange-200" },
  completed:   { label: "Completed",   color: "bg-green-100 text-green-800 border-green-200" },
  approved:    { label: "Approved",    color: "bg-emerald-100 text-emerald-800 border-emerald-200" },
  rejected:    { label: "Rejected",    color: "bg-red-100 text-red-800 border-red-200" },
};

export default function TaskDetail() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const taskId = Number(id);
  const qc = useQueryClient();

  const { data: task, isLoading } = useGetTask(taskId, { query: { enabled: !!taskId, queryKey: getGetTaskQueryKey(taskId) } });
  const { data: me } = useGetMe();
  const { mutate: acceptTask, isPending: accepting } = useAcceptTask();
  const { mutate: rejectTask, isPending: rejecting } = useRejectTask();
  const { mutate: completeTask, isPending: completing } = useCompleteTask();
  const { mutate: approveTask, isPending: approving } = useApproveTask();
  const { mutate: updateProgress } = useUpdateTaskProgress();
  const { mutate: deleteTask, isPending: deleting } = useDeleteTask();

  const [progress, setProgress] = useState<number | null>(null);
  const [showReject, setShowReject] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [showDelete, setShowDelete] = useState(false);

  function invalidate() {
    qc.invalidateQueries({ queryKey: getGetTaskQueryKey(taskId) });
    qc.invalidateQueries({ queryKey: getListTasksQueryKey({}) });
  }

  if (isLoading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="animate-spin text-muted-foreground" size={32} /></div>;
  }
  if (!task) {
    return <div className="p-6 text-muted-foreground">Task not found.</div>;
  }

  const sc = statusConfig[task.status] ?? statusConfig.pending;
  const isAssignee = me && task.assignedToId === me.id;
  const isLead = me?.role === "admin" || me?.role === "lead";
  const currentProgress = progress ?? task.progress;

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <button onClick={() => setLocation("/tasks")} className="flex items-center gap-2 text-muted-foreground hover:text-foreground text-sm transition-colors">
        <ArrowLeft size={16} /> Back to Tasks
      </button>

      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{task.title}</h1>
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${sc.color}`}>{sc.label}</span>
            <span className={`text-xs font-medium ${task.priority === "high" ? "text-red-600" : task.priority === "medium" ? "text-amber-600" : "text-slate-500"}`}>
              {task.priority} priority
            </span>
          </div>
        </div>
        {isLead && (
          <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10" onClick={() => setShowDelete(true)}>
            <Trash2 size={16} />
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
        {task.description && (
          <Card className="md:col-span-2">
            <CardContent className="pt-4">
              <p className="text-muted-foreground">{task.description}</p>
            </CardContent>
          </Card>
        )}
        <Card>
          <CardContent className="pt-4 space-y-2">
            {task.assignedToName && <div><span className="font-medium">Assigned to:</span> {task.assignedToName}</div>}
            {task.assignedByName && <div><span className="font-medium">Assigned by:</span> {task.assignedByName}</div>}
            {task.departmentName && <div><span className="font-medium">Department:</span> {task.departmentName}</div>}
            {task.verticalName && <div><span className="font-medium">Vertical:</span> {task.verticalName}</div>}
            {task.deadline && <div><span className="font-medium">Deadline:</span> {new Date(task.deadline).toLocaleDateString()}</div>}
            <div className="text-muted-foreground text-xs">{formatDistanceToNow(new Date(task.createdAt), { addSuffix: true })}</div>
          </CardContent>
        </Card>

        {/* Progress */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Progress — {currentProgress}%</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="w-full bg-muted rounded-full h-2">
              <div className="bg-primary h-2 rounded-full transition-all" style={{ width: `${currentProgress}%` }} />
            </div>
            {isAssignee && (task.status === "accepted" || task.status === "in_progress") && (
              <div className="space-y-2">
                <Slider
                  min={0} max={100} step={5}
                  value={[currentProgress]}
                  onValueChange={([v]) => setProgress(v)}
                  className="w-full"
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => updateProgress({ taskId, data: { progress: currentProgress } }, { onSuccess: invalidate })}
                >
                  Update Progress
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {task.rejectionReason && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-4">
            <p className="text-red-700 text-sm font-medium">Rejection reason:</p>
            <p className="text-red-600 text-sm mt-1">{task.rejectionReason}</p>
          </CardContent>
        </Card>
      )}

      {/* Actions */}
      <div className="flex flex-wrap gap-3">
        {isAssignee && task.status === "pending" && (
          <>
            <Button
              onClick={() => acceptTask({ taskId }, { onSuccess: invalidate })}
              disabled={accepting}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {accepting ? <Loader2 size={14} className="mr-2 animate-spin" /> : <CheckCircle size={14} className="mr-2" />}
              Accept Task
            </Button>
            <Button
              variant="outline"
              className="border-red-300 text-red-600 hover:bg-red-50"
              onClick={() => setShowReject(true)}
            >
              <XCircle size={14} className="mr-2" /> Reject Task
            </Button>
          </>
        )}
        {isAssignee && (task.status === "accepted" || task.status === "in_progress") && (
          <Button
            onClick={() => completeTask({ taskId }, { onSuccess: invalidate })}
            disabled={completing}
            className="bg-green-600 hover:bg-green-700 text-white"
          >
            {completing ? <Loader2 size={14} className="mr-2 animate-spin" /> : <PlayCircle size={14} className="mr-2" />}
            Mark Complete
          </Button>
        )}
        {isLead && task.status === "completed" && (
          <Button
            onClick={() => approveTask({ taskId }, { onSuccess: invalidate })}
            disabled={approving}
            className="bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            {approving ? <Loader2 size={14} className="mr-2 animate-spin" /> : <ThumbsUp size={14} className="mr-2" />}
            Approve Task
          </Button>
        )}
      </div>

      {/* Reject Dialog */}
      <AlertDialog open={showReject} onOpenChange={setShowReject}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reject Task</AlertDialogTitle>
            <AlertDialogDescription>Provide a reason for rejecting this task (optional).</AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-2 space-y-2">
            <Label>Reason</Label>
            <Textarea value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="Reason for rejection..." rows={3} />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => rejectTask({ taskId, data: { reason: rejectReason || null } }, { onSuccess: () => { setShowReject(false); invalidate(); } })}
            >
              {rejecting ? <Loader2 size={14} className="mr-2 animate-spin" /> : null}
              Reject
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Dialog */}
      <AlertDialog open={showDelete} onOpenChange={setShowDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Task</AlertDialogTitle>
            <AlertDialogDescription>This action cannot be undone. The task will be permanently deleted.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deleteTask({ taskId }, { onSuccess: () => setLocation("/tasks") })}
            >
              {deleting ? <Loader2 size={14} className="mr-2 animate-spin" /> : null}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
