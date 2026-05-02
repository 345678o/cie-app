import { pgTable, integer, primaryKey, timestamp } from "drizzle-orm/pg-core";

export const userVerticalsTable = pgTable("user_verticals", {
  userId: integer("user_id").notNull(),
  verticalId: integer("vertical_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.userId, t.verticalId] })]);

export type UserVertical = typeof userVerticalsTable.$inferSelect;
