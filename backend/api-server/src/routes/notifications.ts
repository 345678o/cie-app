import { Router } from "express";
import { getAuth } from "@clerk/express";
import { supabase } from "../lib/supabase";

const router = Router();

router.get("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { data: dbUser } = await supabase.from("users").select("id").eq("clerk_id", userId).single();
  if (!dbUser) { res.json([]); return; }

  const { data: notifications, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", dbUser.id)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) { res.status(500).json({ error: error.message }); return; }
  res.json(notifications ?? []);
});

router.patch("/:notificationId/read", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { data: updated, error } = await supabase
    .from("notifications")
    .update({ read: true })
    .eq("id", Number(req.params.notificationId))
    .select()
    .single();

  if (error) { res.status(500).json({ error: error.message }); return; }
  res.json(updated);
});

router.patch("/read-all", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { data: dbUser } = await supabase.from("users").select("id").eq("clerk_id", userId).single();
  if (!dbUser) { res.json({ success: true }); return; }

  await supabase
    .from("notifications")
    .update({ read: true })
    .eq("user_id", dbUser.id)
    .eq("read", false);

  res.json({ success: true });
});

export default router;
