import { Router } from "express";
import { getAuth } from "@clerk/express";
import { supabase } from "../lib/supabase";

const router = Router();

router.get("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { data: depts, error } = await supabase
    .from("departments")
    .select("*, users!departments_lead_id_fkey(name)");

  if (error) { res.status(500).json({ error: error.message }); return; }

  const { data: allUsers } = await supabase.from("users").select("id, department_id");
  const countMap: Record<number, number> = {};
  (allUsers ?? []).forEach((u: any) => {
    if (u.department_id) countMap[u.department_id] = (countMap[u.department_id] ?? 0) + 1;
  });

  res.json(
    (depts ?? []).map((d: any) => ({
      ...d,
      leadName: d.users?.name ?? null,
      memberCount: countMap[d.id] ?? 0,
      users: undefined,
    })),
  );
});

router.post("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { name, description, leadId } = req.body;
  const { data: dept, error } = await supabase
    .from("departments")
    .insert({ name, description, lead_id: leadId ?? null })
    .select()
    .single();

  if (error) { res.status(500).json({ error: error.message }); return; }
  res.status(201).json({ ...dept, memberCount: 0, leadName: null });
});

router.get("/:departmentId", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const departmentId = Number(req.params.departmentId);
  const { data: dept } = await supabase
    .from("departments")
    .select("*")
    .eq("id", departmentId)
    .single();

  if (!dept) { res.status(404).json({ error: "Not found" }); return; }

  const { data: members } = await supabase
    .from("users")
    .select("*")
    .eq("department_id", departmentId);

  const lead = (members ?? []).find((m: any) => m.id === dept.lead_id);

  res.json({
    ...dept,
    leadName: lead?.name ?? null,
    members: (members ?? []).map((m: any) => ({ ...m, departmentName: dept.name })),
  });
});

router.patch("/:departmentId", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const departmentId = Number(req.params.departmentId);
  const { name, description, leadId } = req.body;
  const updateData: Record<string, unknown> = {};
  if (name !== undefined) updateData.name = name;
  if (description !== undefined) updateData.description = description;
  if (leadId !== undefined) updateData.lead_id = leadId;

  const { data: updated, error } = await supabase
    .from("departments")
    .update(updateData)
    .eq("id", departmentId)
    .select()
    .single();

  if (error) { res.status(500).json({ error: error.message }); return; }

  const { data: members } = await supabase.from("users").select("id").eq("department_id", departmentId);
  const { data: lead } = updated.lead_id
    ? await supabase.from("users").select("name").eq("id", updated.lead_id).single()
    : { data: null };

  res.json({ ...updated, memberCount: members?.length ?? 0, leadName: lead?.name ?? null });
});

router.delete("/:departmentId", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { error } = await supabase.from("departments").delete().eq("id", Number(req.params.departmentId));
  if (error) { res.status(500).json({ error: error.message }); return; }
  res.status(204).send();
});

export default router;
