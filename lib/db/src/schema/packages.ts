import { pgTable, text, serial, timestamp, integer, boolean, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const packagesTable = pgTable("packages", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  ramMb: integer("ram_mb").notNull(),
  diskMb: integer("disk_mb").notNull(),
  cpuPercent: integer("cpu_percent").notNull(),
  pricePerMonth: real("price_per_month").notNull(),
  isUnlimited: boolean("is_unlimited").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  eggId: integer("egg_id"),
  nodeId: integer("node_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertPackageSchema = createInsertSchema(packagesTable).omit({ id: true, createdAt: true });
export type InsertPackage = z.infer<typeof insertPackageSchema>;
export type Package = typeof packagesTable.$inferSelect;
