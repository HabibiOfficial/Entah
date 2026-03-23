import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { packagesTable } from "./packages";
import { resellersTable } from "./resellers";

export const ordersTable = pgTable("orders", {
  id: serial("id").primaryKey(),
  resellerId: integer("reseller_id").references(() => resellersTable.id),
  packageId: integer("package_id").notNull().references(() => packagesTable.id),
  customerName: text("customer_name").notNull(),
  customerEmail: text("customer_email").notNull(),
  customerWhatsapp: text("customer_whatsapp"),
  serverName: text("server_name").notNull(),
  status: text("status", { enum: ["pending", "approved", "rejected"] }).notNull().default("pending"),
  pterodactylServerId: integer("pterodactyl_server_id"),
  pterodactylServerUuid: text("pterodactyl_server_uuid"),
  pterodactylUserPassword: text("pterodactyl_user_password"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertOrderSchema = createInsertSchema(ordersTable).omit({ id: true, createdAt: true, status: true, pterodactylServerId: true, pterodactylServerUuid: true, pterodactylUserPassword: true });
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type Order = typeof ordersTable.$inferSelect;
