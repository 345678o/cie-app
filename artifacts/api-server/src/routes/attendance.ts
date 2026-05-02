import { Router } from "express";
import { getAuth } from "@clerk/express";
import { db } from "@workspace/db";
import { attendanceTable, usersTable } from "@workspace/db";
import { eq, and, gte, lte, sql } from "drizzle-orm";

const router = Router();

async function getDbUser(clerkId: string) {
  const users = await db.select().from(usersTable).where(eq(usersTable.clerkId, clerkId)).limit(1);
  return users[0] ?? null;
}

function todayDateString() {
  return new Date().toISOString().split("T")[0];
}

router.get("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { userId: qUserId, date, month } = req.query;

  let records = await db
    .select({
      id: attendanceTable.id,
      userId: attendanceTable.userId,
      date: attendanceTable.date,
      status: attendanceTable.status,
      markedAt: attendanceTable.markedAt,
      userName: usersTable.name,
    })
    .from(attendanceTable)
    .leftJoin(usersTable, eq(attendanceTable.userId, usersTable.id));

  if (qUserId) records = records.filter((r) => r.userId === Number(qUserId));
  if (date) records = records.filter((r) => r.date === date);
  if (month) {
    records = records.filter((r) => typeof r.date === "string" && r.date.startsWith(month as string));
  }

  res.json(records.map((r) => ({ ...r, markedAt: r.markedAt.toISOString() })));
});

router.post("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const dbUser = await getDbUser(userId);
  if (!dbUser) { res.status(404).json({ error: "User not found" }); return; }

  const today = todayDateString();
  const { status = "present" } = req.body ?? {};

  const existing = await db
    .select()
    .from(attendanceTable)
    .where(and(eq(attendanceTable.userId, dbUser.id), eq(attendanceTable.date, today)))
    .limit(1);

  if (existing.length > 0) {
    res.status(409).json({ error: "Already marked attendance for today", record: { ...existing[0], markedAt: existing[0].markedAt.toISOString() } });
    return;
  }

  const [record] = await db
    .insert(attendanceTable)
    .values({ userId: dbUser.id, date: today, status })
    .returning();

  res.status(201).json({ ...record, markedAt: record.markedAt.toISOString() });
});

router.get("/today", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const dbUser = await getDbUser(userId);
  if (!dbUser) { res.status(404).json({ error: "User not found" }); return; }

  const today = todayDateString();
  const records = await db
    .select()
    .from(attendanceTable)
    .where(and(eq(attendanceTable.userId, dbUser.id), eq(attendanceTable.date, today)))
    .limit(1);

  if (!records.length) { res.json(null); return; }
  res.json({ ...records[0], markedAt: records[0].markedAt.toISOString() });
});

router.get("/summary", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const dbUser = await getDbUser(userId);
  if (!dbUser) { res.status(404).json({ error: "User not found" }); return; }

  const { userId: qUserId, month } = req.query;
  const targetUserId = qUserId ? Number(qUserId) : dbUser.id;
  const targetMonth = (month as string) ?? new Date().toISOString().slice(0, 7);

  const [year, mon] = targetMonth.split("-").map(Number);
  const start = `${targetMonth}-01`;
  const lastDay = new Date(year, mon, 0).getDate();
  const end = `${targetMonth}-${String(lastDay).padStart(2, "0")}`;

  const records = await db
    .select()
    .from(attendanceTable)
    .where(
      and(
        eq(attendanceTable.userId, targetUserId),
        gte(attendanceTable.date, start),
        lte(attendanceTable.date, end),
      ),
    );

  const present = records.filter((r) => r.status === "present").length;
  const late = records.filter((r) => r.status === "late").length;
  const total = records.length;
  const workingDays = lastDay;

  res.json({ userId: targetUserId, month: targetMonth, present, late, absent: workingDays - total, total, workingDays });
});

export default router;
