import { pgTable, serial, integer, date, text, timestamp, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const ATTENDANCE_SECTIONS = ["Section A", "Section B", "Section C"] as const;
export const ATTENDANCE_ROLES = ["Main Mentor 1", "Main Mentor 2", "Sub Mentor", "Substitute Mentor"] as const;

export const attendanceTable = pgTable(
  "attendance",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull(),
    date: date("date").notNull(),
    status: text("status", { enum: ["present", "absent", "late"] }).notNull().default("present"),
    // "general" = council-wide, "microproject" = microproject vertical
    type: text("type", { enum: ["general", "microproject"] }).notNull().default("general"),
    // Only for microproject attendance
    section: text("section"),
    role: text("role"),
    markedAt: timestamp("marked_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // One entry per user per day per type
    unique("attendance_user_date_type_unique").on(t.userId, t.date, t.type),
  ],
);

export const insertAttendanceSchema = createInsertSchema(attendanceTable).omit({ id: true, markedAt: true });
export type InsertAttendance = z.infer<typeof insertAttendanceSchema>;
export type Attendance = typeof attendanceTable.$inferSelect;
