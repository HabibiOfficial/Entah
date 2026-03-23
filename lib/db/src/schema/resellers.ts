import { pgTable, text, serial, timestamp, boolean, integer } from "drizzle-orm/pg-core";
import { adminsTable } from "./admins";

export const resellersTable = pgTable("resellers", {
  id: serial("id").primaryKey(),
  adminId: integer("admin_id").references(() => adminsTable.id, { onDelete: "set null" }),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  name: text("name").notNull(),
  whatsapp: text("whatsapp"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Reseller = typeof resellersTable.$inferSelect;
export type ResellerPublic = Omit<Reseller, "passwordHash">;
