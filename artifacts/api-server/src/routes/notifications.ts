import { Router } from "express";
import { getAuth } from "@clerk/express";
import { db } from "@workspace/db";
import { notificationsTable, usersTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";

const router = Router();

router.get("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const dbUsers = await db.select().from(usersTable).where(eq(usersTable.clerkId, userId)).limit(1);
  if (!dbUsers.length) { res.json([]); return; }

  const notifications = await db
    .select()
    .from(notificationsTable)
    .where(eq(notificationsTable.userId, dbUsers[0].id))
    .orderBy(desc(notificationsTable.createdAt))
    .limit(50);

  res.json(notifications);
});

router.patch("/:notificationId/read", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const notificationId = Number(req.params.notificationId);
  const [updated] = await db
    .update(notificationsTable)
    .set({ read: true })
    .where(eq(notificationsTable.id, notificationId))
    .returning();

  res.json(updated);
});

router.patch("/read-all", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const dbUsers = await db.select().from(usersTable).where(eq(usersTable.clerkId, userId)).limit(1);
  if (!dbUsers.length) { res.json({ success: true }); return; }

  await db
    .update(notificationsTable)
    .set({ read: true })
    .where(and(eq(notificationsTable.userId, dbUsers[0].id), eq(notificationsTable.read, false)));

  res.json({ success: true });
});

export default router;
