import { Router } from "express";
import { getAuth } from "@clerk/express";
import { supabase } from "../lib/supabase";

const router = Router();

router.get("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const limit = req.query.limit ? Number(req.query.limit) : 50;
  const { data: announcements, error } = await supabase
    .from("announcements")
    .select("*, users!announcements_author_id_fkey(name, avatar_url)")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) { res.status(500).json({ error: error.message }); return; }

  res.json(
    (announcements ?? []).map((a: any) => ({
      ...a,
      authorName: a.users?.name ?? "Admin",
      authorAvatar: a.users?.avatar_url ?? null,
      users: undefined,
    })),
  );
});

router.post("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { data: dbUser } = await supabase.from("users").select("*").eq("clerk_id", userId).single();
  if (!dbUser) { res.status(404).json({ error: "User not found" }); return; }

  const { title, content } = req.body;
  const { data: announcement, error } = await supabase
    .from("announcements")
    .insert({ title, content, author_id: dbUser.id })
    .select()
    .single();

  if (error) { res.status(500).json({ error: error.message }); return; }

  // Notify all other users
  const { data: allUsers } = await supabase.from("users").select("id").neq("id", dbUser.id);
  if (allUsers?.length) {
    await supabase.from("notifications").insert(
      allUsers.map((u: any) => ({
        user_id: u.id,
        type: "announcement",
        title: "New Announcement",
        message: title,
        related_id: announcement.id,
      })),
    );
  }

  res.status(201).json({ ...announcement, authorName: dbUser.name, authorAvatar: dbUser.avatar_url ?? null });
});

router.get("/:announcementId", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { data: a } = await supabase
    .from("announcements")
    .select("*, users!announcements_author_id_fkey(name, avatar_url)")
    .eq("id", Number(req.params.announcementId))
    .single();

  if (!a) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ ...a, authorName: a.users?.name ?? "Admin", authorAvatar: a.users?.avatar_url ?? null, users: undefined });
});

router.delete("/:announcementId", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { error } = await supabase.from("announcements").delete().eq("id", Number(req.params.announcementId));
  if (error) { res.status(500).json({ error: error.message }); return; }
  res.status(204).send();
});

export default router;
