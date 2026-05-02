import { Router } from "express";
import { getAuth } from "@clerk/express";
import { db } from "@workspace/db";
import { departmentsTable, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router = Router();

router.get("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const depts = await db.select().from(departmentsTable);
  const users = await db.select().from(usersTable);

  const result = depts.map((d) => {
    const members = users.filter((u) => u.departmentId === d.id);
    const lead = users.find((u) => u.id === d.leadId);
    return {
      ...d,
      memberCount: members.length,
      leadName: lead?.name ?? null,
    };
  });

  res.json(result);
});

router.post("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { name, description, leadId } = req.body;
  const [dept] = await db.insert(departmentsTable).values({ name, description, leadId }).returning();

  res.status(201).json({ ...dept, memberCount: 0, leadName: null });
});

router.get("/:departmentId", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const departmentId = Number(req.params.departmentId);
  const depts = await db.select().from(departmentsTable).where(eq(departmentsTable.id, departmentId)).limit(1);
  if (!depts.length) { res.status(404).json({ error: "Not found" }); return; }

  const dept = depts[0];
  const users = await db.select().from(usersTable);
  const members = users.filter((u) => u.departmentId === departmentId);
  const lead = users.find((u) => u.id === dept.leadId);

  res.json({
    ...dept,
    leadName: lead?.name ?? null,
    members: members.map((m) => ({ ...m, departmentName: dept.name })),
  });
});

router.patch("/:departmentId", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const departmentId = Number(req.params.departmentId);
  const { name, description, leadId } = req.body;

  const updateData: Partial<{ name: string; description: string | null; leadId: number | null }> = {};
  if (name !== undefined) updateData.name = name;
  if (description !== undefined) updateData.description = description;
  if (leadId !== undefined) updateData.leadId = leadId;

  const [updated] = await db.update(departmentsTable).set(updateData).where(eq(departmentsTable.id, departmentId)).returning();

  const users = await db.select().from(usersTable);
  const members = users.filter((u) => u.departmentId === departmentId);
  const lead = users.find((u) => u.id === updated.leadId);

  res.json({ ...updated, memberCount: members.length, leadName: lead?.name ?? null });
});

router.delete("/:departmentId", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const departmentId = Number(req.params.departmentId);
  await db.delete(departmentsTable).where(eq(departmentsTable.id, departmentId));
  res.status(204).send();
});

export default router;
