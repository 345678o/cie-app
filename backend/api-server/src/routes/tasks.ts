import { Router } from "express";
import { getAuth } from "@clerk/express";
import { supabase } from "../lib/supabase";

const router = Router();

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function getDbUser(clerkId: string) {
  const { data } = await supabase.from("users").select("*").eq("clerk_id", clerkId).single();
  return data ?? null;
}

async function enrichTask(task: any) {
  const [assignedTo, assignedBy, dept, vertical] = await Promise.all([
    task.assigned_to_id
      ? supabase.from("users").select("name, avatar_url").eq("id", task.assigned_to_id).single()
      : Promise.resolve({ data: null }),
    task.assigned_by_id
      ? supabase.from("users").select("name").eq("id", task.assigned_by_id).single()
      : Promise.resolve({ data: null }),
    task.department_id
      ? supabase.from("departments").select("name").eq("id", task.department_id).single()
      : Promise.resolve({ data: null }),
    task.vertical_id
      ? supabase.from("verticals").select("name").eq("id", task.vertical_id).single()
      : Promise.resolve({ data: null }),
  ]);

  return {
    ...task,
    assignedToName: assignedTo.data?.name ?? null,
    assignedToAvatar: assignedTo.data?.avatar_url ?? null,
    assignedByName: assignedBy.data?.name ?? null,
    departmentName: dept.data?.name ?? null,
    verticalName: vertical.data?.name ?? null,
  };
}

async function createNotification(
  userId: number,
  type: string,
  title: string,
  message: string,
  relatedId?: number,
) {
  await supabase.from("notifications").insert({ user_id: userId, type, title, message, related_id: relatedId ?? null });
}

async function logActivity(actorId: number | null, type: string, description: string, relatedId?: number) {
  await supabase.from("activity_log").insert({ actor_id: actorId, type, description, related_id: relatedId ?? null });
}

// ─── Routes ───────────────────────────────────────────────────────────────────

router.get("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { status, departmentId, verticalId, assignedToId, assignedById } = req.query;

  let query = supabase.from("tasks").select("*");
  if (status) query = query.eq("status", status as string);
  if (departmentId) query = query.eq("department_id", Number(departmentId));
  if (verticalId) query = query.eq("vertical_id", Number(verticalId));
  if (assignedToId) query = query.eq("assigned_to_id", Number(assignedToId));
  if (assignedById) query = query.eq("assigned_by_id", Number(assignedById));

  const { data: tasks, error } = await query;
  if (error) { res.status(500).json({ error: error.message }); return; }

  const enriched = await Promise.all((tasks ?? []).map(enrichTask));
  res.json(enriched);
});

router.post("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const dbUser = await getDbUser(userId);
  if (!dbUser) { res.status(404).json({ error: "User not found" }); return; }

  const { title, description, priority, deadline, departmentId, verticalId, assignedToId } = req.body;

  const { data: task, error } = await supabase
    .from("tasks")
    .insert({
      title,
      description: description ?? null,
      priority: priority ?? "medium",
      deadline: deadline ?? null,
      department_id: departmentId ?? null,
      vertical_id: verticalId ?? null,
      assigned_to_id: assignedToId ?? null,
      assigned_by_id: dbUser.id,
      status: "pending",
      progress: 0,
    })
    .select()
    .single();

  if (error) { res.status(500).json({ error: error.message }); return; }

  if (assignedToId) {
    await createNotification(assignedToId, "task_assigned", "New Task Assigned", `You have been assigned: ${title}`, task.id);
  }
  await logActivity(dbUser.id, "task_created", `Task "${title}" was created`, task.id);

  res.status(201).json(await enrichTask(task));
});

router.get("/:taskId", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { data: task } = await supabase.from("tasks").select("*").eq("id", Number(req.params.taskId)).single();
  if (!task) { res.status(404).json({ error: "Not found" }); return; }
  res.json(await enrichTask(task));
});

router.patch("/:taskId", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { title, description, priority, deadline, departmentId, verticalId, assignedToId } = req.body;
  const updateData: Record<string, unknown> = {};
  if (title !== undefined) updateData.title = title;
  if (description !== undefined) updateData.description = description;
  if (priority !== undefined) updateData.priority = priority;
  if (deadline !== undefined) updateData.deadline = deadline ?? null;
  if (departmentId !== undefined) updateData.department_id = departmentId;
  if (verticalId !== undefined) updateData.vertical_id = verticalId;
  if (assignedToId !== undefined) updateData.assigned_to_id = assignedToId;

  const { data: task, error } = await supabase
    .from("tasks")
    .update(updateData)
    .eq("id", Number(req.params.taskId))
    .select()
    .single();

  if (error) { res.status(500).json({ error: error.message }); return; }
  res.json(await enrichTask(task));
});

router.delete("/:taskId", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { error } = await supabase.from("tasks").delete().eq("id", Number(req.params.taskId));
  if (error) { res.status(500).json({ error: error.message }); return; }
  res.status(204).send();
});

router.post("/:taskId/accept", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const dbUser = await getDbUser(userId);
  const taskId = Number(req.params.taskId);

  const { data: task, error } = await supabase
    .from("tasks").update({ status: "accepted" }).eq("id", taskId).select().single();
  if (error) { res.status(500).json({ error: error.message }); return; }

  if (task.assigned_by_id) {
    await createNotification(task.assigned_by_id, "task_accepted", "Task Accepted", `${dbUser?.name ?? "A member"} accepted: "${task.title}"`, taskId);
  }
  await logActivity(dbUser?.id ?? null, "task_accepted", `Task "${task.title}" was accepted`, taskId);
  res.json(await enrichTask(task));
});

router.post("/:taskId/reject", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const dbUser = await getDbUser(userId);
  const taskId = Number(req.params.taskId);
  const { reason } = req.body ?? {};

  const { data: task, error } = await supabase
    .from("tasks").update({ status: "rejected", rejection_reason: reason ?? null }).eq("id", taskId).select().single();
  if (error) { res.status(500).json({ error: error.message }); return; }

  if (task.assigned_by_id) {
    await createNotification(task.assigned_by_id, "task_rejected", "Task Rejected", `${dbUser?.name ?? "A member"} rejected: "${task.title}"`, taskId);
  }
  await logActivity(dbUser?.id ?? null, "task_rejected", `Task "${task.title}" was rejected`, taskId);
  res.json(await enrichTask(task));
});

router.post("/:taskId/complete", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const dbUser = await getDbUser(userId);
  const taskId = Number(req.params.taskId);

  const { data: task, error } = await supabase
    .from("tasks").update({ status: "completed", progress: 100 }).eq("id", taskId).select().single();
  if (error) { res.status(500).json({ error: error.message }); return; }

  if (task.assigned_by_id) {
    await createNotification(task.assigned_by_id, "task_completed", "Task Completed", `${dbUser?.name ?? "A member"} completed: "${task.title}"`, taskId);
  }
  await logActivity(dbUser?.id ?? null, "task_completed", `Task "${task.title}" was marked complete`, taskId);
  res.json(await enrichTask(task));
});

router.post("/:taskId/approve", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const dbUser = await getDbUser(userId);
  const taskId = Number(req.params.taskId);

  const { data: task, error } = await supabase
    .from("tasks").update({ status: "approved" }).eq("id", taskId).select().single();
  if (error) { res.status(500).json({ error: error.message }); return; }

  if (task.assigned_to_id) {
    await createNotification(task.assigned_to_id, "task_approved", "Task Approved", `Your task "${task.title}" has been approved!`, taskId);
  }
  await logActivity(dbUser?.id ?? null, "task_approved", `Task "${task.title}" was approved`, taskId);
  res.json(await enrichTask(task));
});

router.patch("/:taskId/progress", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const taskId = Number(req.params.taskId);
  const { progress } = req.body;
  const clamped = Math.min(100, Math.max(0, progress));

  const { data: task, error } = await supabase
    .from("tasks").update({ progress: clamped, status: "in_progress" }).eq("id", taskId).select().single();
  if (error) { res.status(500).json({ error: error.message }); return; }
  res.json(await enrichTask(task));
});

export default router;
