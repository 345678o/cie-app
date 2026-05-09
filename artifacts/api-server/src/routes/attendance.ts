import { Router } from "express";
import { getAuth } from "@clerk/express";
import { supabase } from "../lib/supabase";

const router = Router();

async function getDbUser(clerkId: string) {
  const { data } = await supabase.from("users").select("*").eq("clerk_id", clerkId).single();
  return data ?? null;
}

function todayDateString() {
  return new Date().toISOString().split("T")[0];
}

async function isInMicroprojects(userId: number): Promise<boolean> {
  const { data } = await supabase
    .from("user_verticals")
    .select("verticals(name)")
    .eq("user_id", userId);
  return (data ?? []).some((uv: any) =>
    uv.verticals?.name?.toLowerCase().includes("microproject"),
  );
}

// GET /attendance
router.get("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const dbUser = await getDbUser(userId);
  if (!dbUser) { res.status(404).json({ error: "User not found" }); return; }

  const { userId: qUserId, date, month, type, section, role } = req.query;
  const canViewAll = dbUser.role === "admin" || dbUser.role === "lead";

  let query = supabase.from("attendance").select("*, users(name)");

  if (!canViewAll) {
    query = query.eq("user_id", dbUser.id);
  } else if (qUserId) {
    query = query.eq("user_id", Number(qUserId));
  }

  if (date) query = query.eq("date", date as string);
  if (month) query = query.like("date", `${month}%`);
  if (type) query = query.eq("type", type as string);
  if (section) query = query.eq("section", section as string);
  if (role) query = query.eq("role", role as string);

  const { data: records, error } = await query.order("date", { ascending: false });
  if (error) { res.status(500).json({ error: error.message }); return; }

  res.json(
    (records ?? []).map((r: any) => ({
      ...r,
      userName: r.users?.name ?? null,
      users: undefined,
    })),
  );
});

// POST /attendance/general
router.post("/general", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const dbUser = await getDbUser(userId);
  if (!dbUser) { res.status(404).json({ error: "User not found" }); return; }

  const today = todayDateString();
  const { data: existing } = await supabase
    .from("attendance")
    .select("*")
    .eq("user_id", dbUser.id)
    .eq("date", today)
    .eq("type", "general")
    .single();

  if (existing) {
    res.status(409).json({ error: "Already marked general attendance for today", record: existing });
    return;
  }

  const { data: record, error } = await supabase
    .from("attendance")
    .insert({ user_id: dbUser.id, date: today, status: "present", type: "general" })
    .select()
    .single();

  if (error) { res.status(500).json({ error: error.message }); return; }
  res.status(201).json(record);
});

// POST /attendance/microproject
router.post("/microproject", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const dbUser = await getDbUser(userId);
  if (!dbUser) { res.status(404).json({ error: "User not found" }); return; }

  const inMicroprojects = await isInMicroprojects(dbUser.id);
  if (!inMicroprojects) {
    res.status(403).json({ error: "You are not a member of the Microprojects vertical" });
    return;
  }

  const { section, role } = req.body ?? {};
  if (!section) { res.status(400).json({ error: "section is required" }); return; }
  if (!role) { res.status(400).json({ error: "role is required" }); return; }

  const today = todayDateString();
  const { data: existing } = await supabase
    .from("attendance")
    .select("*")
    .eq("user_id", dbUser.id)
    .eq("date", today)
    .eq("type", "microproject")
    .single();

  if (existing) {
    res.status(409).json({ error: "Already marked microproject attendance for today", record: existing });
    return;
  }

  const { data: record, error } = await supabase
    .from("attendance")
    .insert({ user_id: dbUser.id, date: today, status: "present", type: "microproject", section, role })
    .select()
    .single();

  if (error) { res.status(500).json({ error: error.message }); return; }
  res.status(201).json(record);
});

// GET /attendance/today
router.get("/today", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const dbUser = await getDbUser(userId);
  if (!dbUser) { res.status(404).json({ error: "User not found" }); return; }

  const today = todayDateString();
  const { data: records } = await supabase
    .from("attendance")
    .select("*")
    .eq("user_id", dbUser.id)
    .eq("date", today);

  const general = (records ?? []).find((r: any) => r.type === "general") ?? null;
  const microproject = (records ?? []).find((r: any) => r.type === "microproject") ?? null;
  const isMicroprojectMember = await isInMicroprojects(dbUser.id);

  res.json({ general, microproject, isMicroprojectMember });
});

// GET /attendance/summary
router.get("/summary", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const dbUser = await getDbUser(userId);
  if (!dbUser) { res.status(404).json({ error: "User not found" }); return; }

  const { userId: qUserId, month, type } = req.query;
  const canViewAll = dbUser.role === "admin" || dbUser.role === "lead";
  const targetUserId = canViewAll && qUserId ? Number(qUserId) : dbUser.id;
  const targetMonth = (month as string) ?? new Date().toISOString().slice(0, 7);

  const [year, mon] = targetMonth.split("-").map(Number);
  const lastDay = new Date(year, mon, 0).getDate();
  const start = `${targetMonth}-01`;
  const end = `${targetMonth}-${String(lastDay).padStart(2, "0")}`;

  let query = supabase
    .from("attendance")
    .select("*")
    .eq("user_id", targetUserId)
    .gte("date", start)
    .lte("date", end);

  if (type) query = query.eq("type", type as string);

  const { data: records } = await query;
  const r = records ?? [];

  res.json({
    userId: targetUserId,
    month: targetMonth,
    type: type ?? null,
    present: r.filter((x: any) => x.status === "present").length,
    late: r.filter((x: any) => x.status === "late").length,
    absent: lastDay - r.length,
    total: r.length,
    workingDays: lastDay,
  });
});

// Legacy POST /attendance → general
router.post("/", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const dbUser = await getDbUser(userId);
  if (!dbUser) { res.status(404).json({ error: "User not found" }); return; }

  const today = todayDateString();
  const { status = "present" } = req.body ?? {};

  const { data: existing } = await supabase
    .from("attendance")
    .select("*")
    .eq("user_id", dbUser.id)
    .eq("date", today)
    .eq("type", "general")
    .single();

  if (existing) {
    res.status(409).json({ error: "Already marked attendance for today", record: existing });
    return;
  }

  const { data: record, error } = await supabase
    .from("attendance")
    .insert({ user_id: dbUser.id, date: today, status, type: "general" })
    .select()
    .single();

  if (error) { res.status(500).json({ error: error.message }); return; }
  res.status(201).json(record);
});

export default router;
