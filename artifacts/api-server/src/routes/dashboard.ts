import { Router } from "express";
import { getAuth } from "@clerk/express";
import { supabase } from "../lib/supabase";

const router = Router();

async function getDbUser(clerkId: string) {
  const { data } = await supabase.from("users").select("*").eq("clerk_id", clerkId).single();
  return data ?? null;
}

router.get("/summary", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const dbUser = await getDbUser(userId);
  if (!dbUser) { res.status(404).json({ error: "User not found" }); return; }

  // Fetch tasks based on role
  let tasksQuery = supabase.from("tasks").select("*");
  if (dbUser.role === "lead" && dbUser.department_id) {
    tasksQuery = tasksQuery.eq("department_id", dbUser.department_id);
  } else if (dbUser.role === "member") {
    tasksQuery = tasksQuery.eq("assigned_to_id", dbUser.id);
  }

  const [
    { data: tasks },
    { data: notifications },
    { data: announcements },
    { data: uvs },
    { data: allUvs },
  ] = await Promise.all([
    tasksQuery,
    supabase.from("notifications").select("id").eq("user_id", dbUser.id).eq("read", false),
    supabase.from("announcements")
      .select("*, users!announcements_author_id_fkey(name, avatar_url)")
      .order("created_at", { ascending: false })
      .limit(3),
    supabase.from("user_verticals").select("vertical_id, verticals(*)").eq("user_id", dbUser.id),
    supabase.from("user_verticals").select("vertical_id"),
  ]);

  const countMap: Record<number, number> = {};
  (allUvs ?? []).forEach((uv: any) => {
    countMap[uv.vertical_id] = (countMap[uv.vertical_id] ?? 0) + 1;
  });

  const myVerticals = (uvs ?? []).map((uv: any) => ({
    ...uv.verticals,
    memberCount: countMap[uv.vertical_id] ?? 0,
  }));

  let departmentTaskCount: number | null = null;
  if (dbUser.role === "lead" && dbUser.department_id) {
    const { data: deptTasks } = await supabase
      .from("tasks").select("id").eq("department_id", dbUser.department_id);
    departmentTaskCount = deptTasks?.length ?? 0;
  }

  const t = tasks ?? [];
  res.json({
    totalTasks: t.length,
    pendingTasks: t.filter((x: any) => x.status === "pending").length,
    inProgressTasks: t.filter((x: any) => x.status === "in_progress" || x.status === "accepted").length,
    completedTasks: t.filter((x: any) => x.status === "completed").length,
    approvedTasks: t.filter((x: any) => x.status === "approved").length,
    unreadNotifications: notifications?.length ?? 0,
    myVerticals,
    recentAnnouncements: (announcements ?? []).map((a: any) => ({
      ...a,
      authorName: a.users?.name ?? "Admin",
      authorAvatar: a.users?.avatar_url ?? null,
      users: undefined,
    })),
    departmentTaskCount,
  });
});

router.get("/activity", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const limit = req.query.limit ? Number(req.query.limit) : 20;
  const { data: logs, error } = await supabase
    .from("activity_log")
    .select("*, users(name, avatar_url)")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) { res.status(500).json({ error: error.message }); return; }

  res.json(
    (logs ?? []).map((log: any) => ({
      id: log.id,
      type: log.type,
      actorName: log.users?.name ?? "System",
      actorAvatar: log.users?.avatar_url ?? null,
      description: log.description,
      createdAt: log.created_at,
    })),
  );
});

router.get("/task-stats", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { departmentId } = req.query;
  let query = supabase.from("tasks").select("*, departments(name), verticals(name)");
  if (departmentId) query = query.eq("department_id", Number(departmentId));

  const { data: tasks, error } = await query;
  if (error) { res.status(500).json({ error: error.message }); return; }

  const byDeptMap: Record<number, any> = {};
  const byVertMap: Record<number, any> = {};

  (tasks ?? []).forEach((t: any) => {
    if (t.department_id && t.departments) {
      if (!byDeptMap[t.department_id]) byDeptMap[t.department_id] = { departmentId: t.department_id, departmentName: t.departments.name, count: 0 };
      byDeptMap[t.department_id].count++;
    }
    if (t.vertical_id && t.verticals) {
      if (!byVertMap[t.vertical_id]) byVertMap[t.vertical_id] = { verticalId: t.vertical_id, verticalName: t.verticals.name, count: 0 };
      byVertMap[t.vertical_id].count++;
    }
  });

  const t = tasks ?? [];
  res.json({
    pending:    t.filter((x: any) => x.status === "pending").length,
    accepted:   t.filter((x: any) => x.status === "accepted").length,
    in_progress: t.filter((x: any) => x.status === "in_progress").length,
    completed:  t.filter((x: any) => x.status === "completed").length,
    approved:   t.filter((x: any) => x.status === "approved").length,
    rejected:   t.filter((x: any) => x.status === "rejected").length,
    byDepartment: Object.values(byDeptMap),
    byVertical: Object.values(byVertMap),
  });
});

export default router;
