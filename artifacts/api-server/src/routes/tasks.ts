import { Router } from "express";
import { getAuth } from "@clerk/express";
import { db } from "@workspace/db";
import {
  tasksTable,
  usersTable,
  departmentsTable,
  verticalsTable,
  notificationsTable,
  activityLogTable,
} from "@workspace/db";
import { eq, inArray } from "drizzle-orm";

const router = Router();

async function enrichTask(task: typeof tasksTable.$inferSelect) {
  const [assignedTo, assignedBy, dept, vertical] = await Promise.all([
    task.assignedToId
      ? db.select().from(usersTable).where(eq(usersTable.id, task.assignedToId)).limit(1)
      : Promise.resolve([]),
    task.assignedById
      ? db.select().from(usersTable).where(eq(usersTable.id, task.assignedById)).limit(1)
      : Promise.resolve([]),
    task.departmentId
      ? db.select().from(departmentsTable).where(eq(departmentsTable.id, task.departmentId)).limit(1)
      : Promise.resolve([]),
    task.verticalId
      ? db.select().from(verticalsTable).where(eq(verticalsTable.id, task.verticalId)).limit(1)
      : Promise.resolve([]),
  ]);

  return {
    ...task,
    deadline: task.deadline ? task.deadline.toISOString() : null,
    assignedToName: assignedTo[0]?.name ?? null,
    assignedToAvatar: assignedTo[0]?.avatarUrl ?? null,
    assignedByName: assignedBy[0]?.name ?? null,
    departmentName: dept[0]?.name ?? null,
    verticalName: vertical[0]?.name ?? null,
  };
}

async function createNotification(
  userId: number,
  type: "task_assigned" | "task_accepted" | "task_rejected" | "task_completed" | "task_approved" | "announcement",
  title: string,
  message: string,
  relatedId?: number,
) {
  await db.insert(notificationsTable).values({ userId, type, title, message, relatedId });
}

async function logActivity(actorId: number | null, type: string, description: string, relatedId?: number) {
  await db.insert(activityLogTable).values({ actorId, type, description, relatedId });
}

async function getDbUser(clerkId: string) {
  const users = await db.select().from(usersTable).where(eq(usersTable.clerkId, clerkId)).limit(1);
  return users[0] ?? null;
}

router.get("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { status, departmentId, verticalId, assignedToId, assignedById } = req.query;

  let tasks = await db.select().from(tasksTable);

  if (status) tasks = tasks.filter((t) => t.status === status);
  if (departmentId) tasks = tasks.filter((t) => t.departmentId === Number(departmentId));
  if (verticalId) tasks = tasks.filter((t) => t.verticalId === Number(verticalId));
  if (assignedToId) tasks = tasks.filter((t) => t.assignedToId === Number(assignedToId));
  if (assignedById) tasks = tasks.filter((t) => t.assignedById === Number(assignedById));

  const enriched = await Promise.all(tasks.map(enrichTask));
  res.json(enriched);
});

router.post("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const dbUser = await getDbUser(userId);
  if (!dbUser) { res.status(404).json({ error: "User not found" }); return; }

  const { title, description, priority, deadline, departmentId, verticalId, assignedToId } = req.body;

  const [task] = await db
    .insert(tasksTable)
    .values({
      title,
      description,
      priority: priority ?? "medium",
      deadline: deadline ? new Date(deadline) : null,
      departmentId,
      verticalId,
      assignedToId,
      assignedById: dbUser.id,
      status: "pending",
    })
    .returning();

  if (assignedToId) {
    await createNotification(
      assignedToId,
      "task_assigned",
      "New Task Assigned",
      `You have been assigned: ${title}`,
      task.id,
    );
  }

  await logActivity(dbUser.id, "task_created", `Task "${title}" was created`, task.id);

  const enriched = await enrichTask(task);
  res.status(201).json(enriched);
});

router.get("/:taskId", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const taskId = Number(req.params.taskId);
  const tasks = await db.select().from(tasksTable).where(eq(tasksTable.id, taskId)).limit(1);
  if (!tasks.length) { res.status(404).json({ error: "Not found" }); return; }

  res.json(await enrichTask(tasks[0]));
});

router.patch("/:taskId", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const taskId = Number(req.params.taskId);
  const { title, description, priority, deadline, departmentId, verticalId, assignedToId } = req.body;

  const updateData: Record<string, unknown> = {};
  if (title !== undefined) updateData.title = title;
  if (description !== undefined) updateData.description = description;
  if (priority !== undefined) updateData.priority = priority;
  if (deadline !== undefined) updateData.deadline = deadline ? new Date(deadline) : null;
  if (departmentId !== undefined) updateData.departmentId = departmentId;
  if (verticalId !== undefined) updateData.verticalId = verticalId;
  if (assignedToId !== undefined) updateData.assignedToId = assignedToId;

  const [task] = await db.update(tasksTable).set(updateData).where(eq(tasksTable.id, taskId)).returning();
  res.json(await enrichTask(task));
});

router.delete("/:taskId", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  await db.delete(tasksTable).where(eq(tasksTable.id, Number(req.params.taskId)));
  res.status(204).send();
});

router.post("/:taskId/accept", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const dbUser = await getDbUser(userId);
  const taskId = Number(req.params.taskId);

  const [task] = await db
    .update(tasksTable)
    .set({ status: "accepted" })
    .where(eq(tasksTable.id, taskId))
    .returning();

  if (task.assignedById) {
    await createNotification(task.assignedById, "task_accepted", "Task Accepted", `${dbUser?.name ?? "A member"} accepted: "${task.title}"`, taskId);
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

  const [task] = await db
    .update(tasksTable)
    .set({ status: "rejected", rejectionReason: reason ?? null })
    .where(eq(tasksTable.id, taskId))
    .returning();

  if (task.assignedById) {
    await createNotification(task.assignedById, "task_rejected", "Task Rejected", `${dbUser?.name ?? "A member"} rejected: "${task.title}"`, taskId);
  }
  await logActivity(dbUser?.id ?? null, "task_rejected", `Task "${task.title}" was rejected`, taskId);

  res.json(await enrichTask(task));
});

router.post("/:taskId/complete", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const dbUser = await getDbUser(userId);
  const taskId = Number(req.params.taskId);

  const [task] = await db
    .update(tasksTable)
    .set({ status: "completed", progress: 100 })
    .where(eq(tasksTable.id, taskId))
    .returning();

  if (task.assignedById) {
    await createNotification(task.assignedById, "task_completed", "Task Completed", `${dbUser?.name ?? "A member"} completed: "${task.title}"`, taskId);
  }
  await logActivity(dbUser?.id ?? null, "task_completed", `Task "${task.title}" was marked complete`, taskId);

  res.json(await enrichTask(task));
});

router.post("/:taskId/approve", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const dbUser = await getDbUser(userId);
  const taskId = Number(req.params.taskId);

  const [task] = await db
    .update(tasksTable)
    .set({ status: "approved" })
    .where(eq(tasksTable.id, taskId))
    .returning();

  if (task.assignedToId) {
    await createNotification(task.assignedToId, "task_approved", "Task Approved", `Your task "${task.title}" has been approved!`, taskId);
  }
  await logActivity(dbUser?.id ?? null, "task_approved", `Task "${task.title}" was approved`, taskId);

  res.json(await enrichTask(task));
});

router.patch("/:taskId/progress", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const taskId = Number(req.params.taskId);
  const { progress } = req.body;

  const status = progress >= 100 ? "in_progress" : "in_progress";

  const [task] = await db
    .update(tasksTable)
    .set({ progress: Math.min(100, Math.max(0, progress)), status })
    .where(eq(tasksTable.id, taskId))
    .returning();

  res.json(await enrichTask(task));
});

export default router;
