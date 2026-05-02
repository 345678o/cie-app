import { Router } from "express";
import { getAuth } from "@clerk/express";
import { db } from "@workspace/db";
import { announcementsTable, usersTable, notificationsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";

const router = Router();

router.get("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const limit = req.query.limit ? Number(req.query.limit) : 50;
  const announcements = await db
    .select()
    .from(announcementsTable)
    .orderBy(desc(announcementsTable.createdAt))
    .limit(limit);

  const authorIds = [...new Set(announcements.map((a) => a.authorId))];
  const authors = authorIds.length
    ? await db.select().from(usersTable).where(
        authorIds.length === 1 ? eq(usersTable.id, authorIds[0]) : eq(usersTable.id, authorIds[0])
      )
    : [];

  const allAuthors = await db.select().from(usersTable);
  const authorMap = Object.fromEntries(allAuthors.map((u) => [u.id, u]));

  res.json(
    announcements.map((a) => ({
      ...a,
      authorName: authorMap[a.authorId]?.name ?? "Admin",
      authorAvatar: authorMap[a.authorId]?.avatarUrl ?? null,
    })),
  );
});

router.post("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const dbUsers = await db.select().from(usersTable).where(eq(usersTable.clerkId, userId)).limit(1);
  if (!dbUsers.length) { res.status(404).json({ error: "User not found" }); return; }

  const dbUser = dbUsers[0];
  const { title, content } = req.body;

  const [announcement] = await db
    .insert(announcementsTable)
    .values({ title, content, authorId: dbUser.id })
    .returning();

  const allUsers = await db.select().from(usersTable);
  const otherUsers = allUsers.filter((u) => u.id !== dbUser.id);

  if (otherUsers.length > 0) {
    await db.insert(notificationsTable).values(
      otherUsers.map((u) => ({
        userId: u.id,
        type: "announcement" as const,
        title: "New Announcement",
        message: title,
        relatedId: announcement.id,
      })),
    );
  }

  res.status(201).json({
    ...announcement,
    authorName: dbUser.name,
    authorAvatar: dbUser.avatarUrl ?? null,
  });
});

router.get("/:announcementId", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const announcementId = Number(req.params.announcementId);
  const rows = await db.select().from(announcementsTable).where(eq(announcementsTable.id, announcementId)).limit(1);
  if (!rows.length) { res.status(404).json({ error: "Not found" }); return; }

  const a = rows[0];
  const authors = await db.select().from(usersTable).where(eq(usersTable.id, a.authorId)).limit(1);
  res.json({
    ...a,
    authorName: authors[0]?.name ?? "Admin",
    authorAvatar: authors[0]?.avatarUrl ?? null,
  });
});

router.delete("/:announcementId", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  await db.delete(announcementsTable).where(eq(announcementsTable.id, Number(req.params.announcementId)));
  res.status(204).send();
});

export default router;
