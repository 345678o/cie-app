import { Router } from "express";
import { getAuth } from "@clerk/express";
import { supabase } from "../lib/supabase";

const router = Router();

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function getDbUser(clerkId: string) {
  const { data } = await supabase
    .from("users")
    .select("*")
    .eq("clerk_id", clerkId)
    .limit(1)
    .single();
  return data ?? null;
}

async function enrichUser(user: any) {
  if (!user?.department_id) return { ...user, departmentName: null };
  const { data: dept } = await supabase
    .from("departments")
    .select("name")
    .eq("id", user.department_id)
    .single();
  return { ...user, departmentName: dept?.name ?? null };
}

// ─── Routes ───────────────────────────────────────────────────────────────────

// POST /users/sync — called after Clerk login
router.post("/sync", async (req, res) => {
  const { userId, sessionClaims } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const email = (sessionClaims?.email as string) ?? "";
  const name =
    (sessionClaims?.name as string) ??
    (sessionClaims?.email as string)?.split("@")[0] ??
    "User";

  const { data: existing } = await supabase
    .from("users")
    .select("*")
    .eq("clerk_id", userId)
    .single();

  if (existing) {
    res.json(await enrichUser(existing));
    return;
  }

  const { data: newUser, error } = await supabase
    .from("users")
    .insert({ clerk_id: userId, email, name, role: "member" })
    .select()
    .single();

  if (error) { res.status(500).json({ error: error.message }); return; }
  res.json({ ...newUser, departmentName: null });
});

// GET /users/me
router.get("/me", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { data: user } = await supabase
    .from("users")
    .select("*")
    .eq("clerk_id", userId)
    .single();

  if (!user) { res.status(404).json({ error: "User not found" }); return; }
  res.json(await enrichUser(user));
});

// PUT /users/me
router.put("/me", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { name, avatarUrl } = req.body;
  const { data: updated, error } = await supabase
    .from("users")
    .update({ name, avatar_url: avatarUrl })
    .eq("clerk_id", userId)
    .select()
    .single();

  if (error) { res.status(500).json({ error: error.message }); return; }
  res.json(await enrichUser(updated));
});

// GET /users
router.get("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { role, departmentId } = req.query;

  let query = supabase.from("users").select("*, departments(name)");
  if (role) query = query.eq("role", role as string);
  if (departmentId) query = query.eq("department_id", Number(departmentId));

  const { data: users, error } = await query;
  if (error) { res.status(500).json({ error: error.message }); return; }

  res.json(
    (users ?? []).map((u: any) => ({
      ...u,
      departmentName: u.departments?.name ?? null,
      departments: undefined,
    })),
  );
});

// GET /users/:userId
router.get("/:userId", async (req, res) => {
  const { userId: clerkId } = getAuth(req);
  if (!clerkId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { data: user } = await supabase
    .from("users")
    .select("*, departments(name)")
    .eq("id", Number(req.params.userId))
    .single();

  if (!user) { res.status(404).json({ error: "User not found" }); return; }
  res.json({ ...user, departmentName: user.departments?.name ?? null, departments: undefined });
});

// PATCH /users/:userId (admin)
router.patch("/:userId", async (req, res) => {
  const { userId: clerkId } = getAuth(req);
  if (!clerkId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { role, departmentId, name } = req.body;
  const updateData: Record<string, unknown> = {};
  if (role !== undefined) updateData.role = role;
  if (departmentId !== undefined) updateData.department_id = departmentId;
  if (name !== undefined) updateData.name = name;

  const { data: updated, error } = await supabase
    .from("users")
    .update(updateData)
    .eq("id", Number(req.params.userId))
    .select()
    .single();

  if (error) { res.status(500).json({ error: error.message }); return; }
  res.json(await enrichUser(updated));
});

// DELETE /users/:userId (admin)
router.delete("/:userId", async (req, res) => {
  const { userId: clerkId } = getAuth(req);
  if (!clerkId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { error } = await supabase.from("users").delete().eq("id", Number(req.params.userId));
  if (error) { res.status(500).json({ error: error.message }); return; }
  res.status(204).send();
});

// GET /users/:userId/verticals
router.get("/:userId/verticals", async (req, res) => {
  const { userId: clerkId } = getAuth(req);
  if (!clerkId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const userId = Number(req.params.userId);
  const { data: uvs } = await supabase
    .from("user_verticals")
    .select("vertical_id, verticals(*)")
    .eq("user_id", userId);

  if (!uvs?.length) { res.json([]); return; }

  const { data: allUvs } = await supabase.from("user_verticals").select("vertical_id");
  const countMap: Record<number, number> = {};
  (allUvs ?? []).forEach((uv: any) => {
    countMap[uv.vertical_id] = (countMap[uv.vertical_id] ?? 0) + 1;
  });

  res.json(
    uvs.map((uv: any) => ({
      ...uv.verticals,
      memberCount: countMap[uv.vertical_id] ?? 0,
    })),
  );
});

// POST /users/:userId/verticals
router.post("/:userId/verticals", async (req, res) => {
  const { userId: clerkId } = getAuth(req);
  if (!clerkId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { verticalId } = req.body;
  await supabase
    .from("user_verticals")
    .upsert({ user_id: Number(req.params.userId), vertical_id: verticalId }, { onConflict: "user_id,vertical_id" });

  res.json({ success: true });
});

// DELETE /users/:userId/verticals
router.delete("/:userId/verticals", async (req, res) => {
  const { userId: clerkId } = getAuth(req);
  if (!clerkId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { verticalId } = req.body;
  await supabase
    .from("user_verticals")
    .delete()
    .eq("user_id", Number(req.params.userId))
    .eq("vertical_id", verticalId);

  res.status(204).send();
});

export default router;
