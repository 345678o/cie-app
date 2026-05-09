import { Router } from "express";
import { getAuth } from "@clerk/express";
import { supabase } from "../lib/supabase";

const router = Router();

router.get("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { data: verts, error } = await supabase.from("verticals").select("*");
  if (error) { res.status(500).json({ error: error.message }); return; }

  const { data: uvs } = await supabase.from("user_verticals").select("vertical_id");
  const countMap: Record<number, number> = {};
  (uvs ?? []).forEach((uv: any) => {
    countMap[uv.vertical_id] = (countMap[uv.vertical_id] ?? 0) + 1;
  });

  res.json((verts ?? []).map((v: any) => ({ ...v, memberCount: countMap[v.id] ?? 0 })));
});

router.post("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { name, description } = req.body;
  const { data: vert, error } = await supabase
    .from("verticals")
    .insert({ name, description })
    .select()
    .single();

  if (error) { res.status(500).json({ error: error.message }); return; }
  res.status(201).json({ ...vert, memberCount: 0 });
});

router.get("/:verticalId", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const verticalId = Number(req.params.verticalId);
  const { data: vert } = await supabase.from("verticals").select("*").eq("id", verticalId).single();
  if (!vert) { res.status(404).json({ error: "Not found" }); return; }

  const { data: uvs } = await supabase
    .from("user_verticals")
    .select("user_id, users(*)")
    .eq("vertical_id", verticalId);

  const members = (uvs ?? []).map((uv: any) => ({ ...uv.users, departmentName: null }));
  res.json({ ...vert, members });
});

router.patch("/:verticalId", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const verticalId = Number(req.params.verticalId);
  const { name, description } = req.body;
  const updateData: Record<string, unknown> = {};
  if (name !== undefined) updateData.name = name;
  if (description !== undefined) updateData.description = description;

  const { data: updated, error } = await supabase
    .from("verticals")
    .update(updateData)
    .eq("id", verticalId)
    .select()
    .single();

  if (error) { res.status(500).json({ error: error.message }); return; }

  const { data: uvs } = await supabase.from("user_verticals").select("id").eq("vertical_id", verticalId);
  res.json({ ...updated, memberCount: uvs?.length ?? 0 });
});

router.delete("/:verticalId", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { error } = await supabase.from("verticals").delete().eq("id", Number(req.params.verticalId));
  if (error) { res.status(500).json({ error: error.message }); return; }
  res.status(204).send();
});

export default router;
