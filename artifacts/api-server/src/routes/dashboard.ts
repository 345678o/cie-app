import { Router } from "express";
import { getAuth } from "@clerk/express";
import { db } from "@workspace/db";
import {
  usersTable,
  tasksTable,
  notificationsTable,
  announcementsTable,
  userVerticalsTable,
  verticalsTable,
  departmentsTable,
  activityLogTable,
} from "@workspace/db";
import { eq, and, desc, inArray } from "drizzle-orm";

const router = Router();

async function getDbUser(clerkId: string) {
  const users = await db.select().from(usersTable).where(eq(usersTable.clerkId, clerkId)).limit(1);
  return users[0] ?? null;
}

router.get("/summary", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const dbUser = await getDbUser(userId);
  if (!dbUser) { res.status(404).json({ error: "User not found" }); return; }

  const [tasks, notifications, announcements, uvs] = await Promise.all([
    dbUser.role === "admin"
      ? db.select().from(tasksTable)
      : dbUser.role === "lead" && dbUser.departmentId
        ? db.select().from(tasksTable).where(eq(tasksTable.departmentId, dbUser.departmentId))
        : db.select().from(tasksTable).where(eq(tasksTable.assignedToId, dbUser.id)),
    db.select().from(notificationsTable).where(and(eq(notificationsTable.userId, dbUser.id), eq(notificationsTable.read, false))),
    db.select().from(announcementsTable).orderBy(desc(announcementsTable.createdAt)).limit(3),
    db.select().from(userVerticalsTable).where(eq(userVerticalsTable.userId, dbUser.id)),
  ]);

  const verticalIds = uvs.map((uv) => uv.verticalId);
  const myVerticals = verticalIds.length
    ? await db.select().from(verticalsTable).where(inArray(verticalsTable.id, verticalIds))
    : [];

  const allUvs = await db.select().from(userVerticalsTable);
  const countMap: Record<number, number> = {};
  allUvs.forEach((uv) => { countMap[uv.verticalId] = (countMap[uv.verticalId] ?? 0) + 1; });

  const authorIds = [...new Set(announcements.map((a) => a.authorId))];
  const allAuthors = await db.select().from(usersTable);
  const authorMap = Object.fromEntries(allAuthors.map((u) => [u.id, u]));

  let departmentTaskCount: number | null = null;
  if (dbUser.role === "lead" && dbUser.departmentId) {
    const deptTasks = await db.select().from(tasksTable).where(eq(tasksTable.departmentId, dbUser.departmentId));
    departmentTaskCount = deptTasks.length;
  }

  res.json({
    totalTasks: tasks.length,
    pendingTasks: tasks.filter((t) => t.status === "pending").length,
    inProgressTasks: tasks.filter((t) => t.status === "in_progress" || t.status === "accepted").length,
    completedTasks: tasks.filter((t) => t.status === "completed").length,
    approvedTasks: tasks.filter((t) => t.status === "approved").length,
    unreadNotifications: notifications.length,
    myVerticals: myVerticals.map((v) => ({ ...v, memberCount: countMap[v.id] ?? 0 })),
    recentAnnouncements: announcements.map((a) => ({
      ...a,
      authorName: authorMap[a.authorId]?.name ?? "Admin",
      authorAvatar: authorMap[a.authorId]?.avatarUrl ?? null,
    })),
    departmentTaskCount,
  });
});

router.get("/activity", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const limit = req.query.limit ? Number(req.query.limit) : 20;
  const logs = await db
    .select()
    .from(activityLogTable)
    .orderBy(desc(activityLogTable.createdAt))
    .limit(limit);

  const actorIds = [...new Set(logs.map((l) => l.actorId).filter(Boolean) as number[])];
  const actors = actorIds.length
    ? await db.select().from(usersTable).where(inArray(usersTable.id, actorIds))
    : [];
  const actorMap = Object.fromEntries(actors.map((a) => [a.id, a]));

  res.json(
    logs.map((log) => ({
      id: log.id,
      type: log.type,
      actorName: log.actorId ? actorMap[log.actorId]?.name ?? "System" : "System",
      actorAvatar: log.actorId ? actorMap[log.actorId]?.avatarUrl ?? null : null,
      description: log.description,
      createdAt: log.createdAt,
    })),
  );
});

router.get("/task-stats", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { departmentId } = req.query;
  let tasks = await db.select().from(tasksTable);
  if (departmentId) tasks = tasks.filter((t) => t.departmentId === Number(departmentId));

  const [allDepts, allVerts] = await Promise.all([
    db.select().from(departmentsTable),
    db.select().from(verticalsTable),
  ]);

  const byDeptMap: Record<number, { departmentId: number; departmentName: string; count: number }> = {};
  const byVertMap: Record<number, { verticalId: number; verticalName: string; count: number }> = {};

  tasks.forEach((t) => {
    if (t.departmentId) {
      const dept = allDepts.find((d) => d.id === t.departmentId);
      if (dept) {
        if (!byDeptMap[dept.id]) byDeptMap[dept.id] = { departmentId: dept.id, departmentName: dept.name, count: 0 };
        byDeptMap[dept.id].count++;
      }
    }
    if (t.verticalId) {
      const vert = allVerts.find((v) => v.id === t.verticalId);
      if (vert) {
        if (!byVertMap[vert.id]) byVertMap[vert.id] = { verticalId: vert.id, verticalName: vert.name, count: 0 };
        byVertMap[vert.id].count++;
      }
    }
  });

  res.json({
    pending: tasks.filter((t) => t.status === "pending").length,
    accepted: tasks.filter((t) => t.status === "accepted").length,
    in_progress: tasks.filter((t) => t.status === "in_progress").length,
    completed: tasks.filter((t) => t.status === "completed").length,
    approved: tasks.filter((t) => t.status === "approved").length,
    rejected: tasks.filter((t) => t.status === "rejected").length,
    byDepartment: Object.values(byDeptMap),
    byVertical: Object.values(byVertMap),
  });
});

export default router;
