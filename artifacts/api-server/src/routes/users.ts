import { Router } from "express";
import { getAuth } from "@clerk/express";
import { db } from "@workspace/db";
import {
  usersTable,
  userVerticalsTable,
  verticalsTable,
  departmentsTable,
} from "@workspace/db";
import { eq, and, inArray } from "drizzle-orm";

const router = Router();

router.post("/sync", async (req, res) => {
  const { userId, sessionClaims } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const email = (sessionClaims?.email as string) ?? "";
  const name =
    (sessionClaims?.name as string) ??
    (sessionClaims?.email as string)?.split("@")[0] ??
    "User";

  const existing = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.clerkId, userId))
    .limit(1);

  if (existing.length > 0) {
    const user = existing[0];
    let deptName: string | null = null;
    if (user.departmentId) {
      const dept = await db
        .select()
        .from(departmentsTable)
        .where(eq(departmentsTable.id, user.departmentId))
        .limit(1);
      deptName = dept[0]?.name ?? null;
    }
    res.json({ ...user, departmentName: deptName });
    return;
  }

  const [newUser] = await db
    .insert(usersTable)
    .values({ clerkId: userId, email, name, role: "member" })
    .returning();

  res.json({ ...newUser, departmentName: null });
});

router.get("/me", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const users = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.clerkId, userId))
    .limit(1);

  if (!users.length) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const user = users[0];
  let deptName: string | null = null;
  if (user.departmentId) {
    const dept = await db
      .select()
      .from(departmentsTable)
      .where(eq(departmentsTable.id, user.departmentId))
      .limit(1);
    deptName = dept[0]?.name ?? null;
  }

  res.json({ ...user, departmentName: deptName });
});

router.put("/me", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const { name, avatarUrl } = req.body;

  const [updated] = await db
    .update(usersTable)
    .set({ name, avatarUrl })
    .where(eq(usersTable.clerkId, userId))
    .returning();

  res.json({ ...updated, departmentName: null });
});

router.get("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const { role, departmentId } = req.query;

  let query = db.select().from(usersTable);
  const users = await query;

  const filtered = users.filter((u) => {
    if (role && u.role !== role) return false;
    if (departmentId && u.departmentId !== Number(departmentId)) return false;
    return true;
  });

  const deptIds = [...new Set(filtered.map((u) => u.departmentId).filter(Boolean) as number[])];
  const depts = deptIds.length
    ? await db.select().from(departmentsTable).where(inArray(departmentsTable.id, deptIds))
    : [];
  const deptMap = Object.fromEntries(depts.map((d) => [d.id, d.name]));

  res.json(filtered.map((u) => ({ ...u, departmentName: u.departmentId ? deptMap[u.departmentId] ?? null : null })));
});

router.get("/:userId", async (req, res) => {
  const { userId: clerkId } = getAuth(req);
  if (!clerkId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const userId = Number(req.params.userId);
  const users = await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1);
  if (!users.length) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  const user = users[0];
  let deptName: string | null = null;
  if (user.departmentId) {
    const dept = await db.select().from(departmentsTable).where(eq(departmentsTable.id, user.departmentId)).limit(1);
    deptName = dept[0]?.name ?? null;
  }

  res.json({ ...user, departmentName: deptName });
});

router.patch("/:userId", async (req, res) => {
  const { userId: clerkId } = getAuth(req);
  if (!clerkId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const userId = Number(req.params.userId);
  const { role, departmentId, name } = req.body;

  const updateData: Partial<{ role: "admin" | "lead" | "member"; departmentId: number | null; name: string }> = {};
  if (role !== undefined) updateData.role = role;
  if (departmentId !== undefined) updateData.departmentId = departmentId;
  if (name !== undefined) updateData.name = name;

  const [updated] = await db
    .update(usersTable)
    .set(updateData)
    .where(eq(usersTable.id, userId))
    .returning();

  res.json({ ...updated, departmentName: null });
});

router.delete("/:userId", async (req, res) => {
  const { userId: clerkId } = getAuth(req);
  if (!clerkId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const userId = Number(req.params.userId);
  await db.delete(usersTable).where(eq(usersTable.id, userId));
  res.status(204).send();
});

router.get("/:userId/verticals", async (req, res) => {
  const { userId: clerkId } = getAuth(req);
  if (!clerkId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const userId = Number(req.params.userId);
  const uvs = await db.select().from(userVerticalsTable).where(eq(userVerticalsTable.userId, userId));
  if (!uvs.length) {
    res.json([]);
    return;
  }

  const verticalIds = uvs.map((uv) => uv.verticalId);
  const verts = await db.select().from(verticalsTable).where(inArray(verticalsTable.id, verticalIds));

  const uvCounts = await db.select().from(userVerticalsTable);
  const countMap: Record<number, number> = {};
  uvCounts.forEach((uv) => {
    countMap[uv.verticalId] = (countMap[uv.verticalId] ?? 0) + 1;
  });

  res.json(verts.map((v) => ({ ...v, memberCount: countMap[v.id] ?? 0 })));
});

router.post("/:userId/verticals", async (req, res) => {
  const { userId: clerkId } = getAuth(req);
  if (!clerkId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const userId = Number(req.params.userId);
  const { verticalId } = req.body;

  await db
    .insert(userVerticalsTable)
    .values({ userId, verticalId })
    .onConflictDoNothing();

  res.json({ success: true });
});

router.delete("/:userId/verticals", async (req, res) => {
  const { userId: clerkId } = getAuth(req);
  if (!clerkId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const userId = Number(req.params.userId);
  const { verticalId } = req.body;

  await db
    .delete(userVerticalsTable)
    .where(and(eq(userVerticalsTable.userId, userId), eq(userVerticalsTable.verticalId, verticalId)));

  res.status(204).send();
});

export default router;
