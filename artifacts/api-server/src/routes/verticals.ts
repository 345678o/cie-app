import { Router } from "express";
import { getAuth } from "@clerk/express";
import { db } from "@workspace/db";
import { verticalsTable, userVerticalsTable, usersTable } from "@workspace/db";
import { eq, inArray } from "drizzle-orm";

const router = Router();

router.get("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const verts = await db.select().from(verticalsTable);
  const uvs = await db.select().from(userVerticalsTable);

  const countMap: Record<number, number> = {};
  uvs.forEach((uv) => { countMap[uv.verticalId] = (countMap[uv.verticalId] ?? 0) + 1; });

  res.json(verts.map((v) => ({ ...v, memberCount: countMap[v.id] ?? 0 })));
});

router.post("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { name, description } = req.body;
  const [vert] = await db.insert(verticalsTable).values({ name, description }).returning();
  res.status(201).json({ ...vert, memberCount: 0 });
});

router.get("/:verticalId", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const verticalId = Number(req.params.verticalId);
  const verts = await db.select().from(verticalsTable).where(eq(verticalsTable.id, verticalId)).limit(1);
  if (!verts.length) { res.status(404).json({ error: "Not found" }); return; }

  const vert = verts[0];
  const uvs = await db.select().from(userVerticalsTable).where(eq(userVerticalsTable.verticalId, verticalId));
  const memberIds = uvs.map((uv) => uv.userId);
  const members = memberIds.length
    ? await db.select().from(usersTable).where(inArray(usersTable.id, memberIds))
    : [];

  res.json({ ...vert, members: members.map((m) => ({ ...m, departmentName: null })) });
});

router.patch("/:verticalId", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const verticalId = Number(req.params.verticalId);
  const { name, description } = req.body;
  const updateData: Partial<{ name: string; description: string | null }> = {};
  if (name !== undefined) updateData.name = name;
  if (description !== undefined) updateData.description = description;

  const [updated] = await db.update(verticalsTable).set(updateData).where(eq(verticalsTable.id, verticalId)).returning();

  const uvs = await db.select().from(userVerticalsTable).where(eq(userVerticalsTable.verticalId, verticalId));
  res.json({ ...updated, memberCount: uvs.length });
});

router.delete("/:verticalId", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const verticalId = Number(req.params.verticalId);
  await db.delete(verticalsTable).where(eq(verticalsTable.id, verticalId));
  res.status(204).send();
});

export default router;
