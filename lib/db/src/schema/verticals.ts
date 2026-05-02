import { pgTable, text, serial, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const verticalsTable = pgTable("verticals", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  description: text("description"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertVerticalSchema = createInsertSchema(verticalsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertVertical = z.infer<typeof insertVerticalSchema>;
export type Vertical = typeof verticalsTable.$inferSelect;
