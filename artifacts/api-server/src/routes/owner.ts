import { Router, type IRouter } from "express";
import { db, adminsTable, resellersTable, ordersTable, packagesTable, paymentMethodsTable, settingsTable } from "@workspace/db";
import { eq, count, asc, desc, sum, sql } from "drizzle-orm";
import { hashPassword, verifyPassword } from "../lib/auth";
import { requireOwnerAuth } from "../lib/adminAuth";
import { getOrCreateUser, createServer } from "../lib/pterodactyl";

const router: IRouter = Router();

// All owner routes require owner auth
router.use("/owner", requireOwnerAuth);

// Stats overview
router.get("/owner/stats", async (req, res): Promise<void> => {
  const [
    [totalAdmins], [activeAdmins],
    [totalResellers], [activeResellers],
    [totalOrders], [approvedOrders], [pendingOrders],
  ] = await Promise.all([
    db.select({ count: count() }).from(adminsTable),
    db.select({ count: count() }).from(adminsTable).where(eq(adminsTable.isActive, true)),
    db.select({ count: count() }).from(resellersTable),
    db.select({ count: count() }).from(resellersTable).where(eq(resellersTable.isActive, true)),
    db.select({ count: count() }).from(ordersTable),
    db.select({ count: count() }).from(ordersTable).where(eq(ordersTable.status, "approved")),
    db.select({ count: count() }).from(ordersTable).where(eq(ordersTable.status, "pending")),
  ]);

  res.json({
    totalAdmins: totalAdmins.count,
    activeAdmins: activeAdmins.count,
    totalResellers: totalResellers.count,
    activeResellers: activeResellers.count,
    totalOrders: totalOrders.count,
    approvedOrders: approvedOrders.count,
    pendingOrders: pendingOrders.count,
  });
});

// List all admins with reseller count
router.get("/owner/admins", async (req, res): Promise<void> => {
  const admins = await db
    .select({
      id: adminsTable.id,
      username: adminsTable.username,
      name: adminsTable.name,
      whatsapp: adminsTable.whatsapp,
      isActive: adminsTable.isActive,
      createdAt: adminsTable.createdAt,
    })
    .from(adminsTable)
    .orderBy(asc(adminsTable.createdAt));

  // Get reseller count per admin
  const resellerCounts = await db
    .select({ adminId: resellersTable.adminId, count: count() })
    .from(resellersTable)
    .groupBy(resellersTable.adminId);

  const countMap = new Map(resellerCounts.map((r) => [r.adminId, r.count]));

  res.json(admins.map((a) => ({ ...a, resellerCount: countMap.get(a.id) ?? 0 })));
});

// Create admin
router.post("/owner/admins", async (req, res): Promise<void> => {
  const { username, password, name, whatsapp } = req.body;
  if (!username || !password || !name) {
    res.status(400).json({ error: "username, password, dan name wajib diisi." });
    return;
  }
  if (password.length < 6) {
    res.status(400).json({ error: "Password minimal 6 karakter." });
    return;
  }
  try {
    const [admin] = await db
      .insert(adminsTable)
      .values({
        username: username.trim().toLowerCase(),
        passwordHash: hashPassword(password),
        name: name.trim(),
        whatsapp: whatsapp || null,
      })
      .returning({
        id: adminsTable.id,
        username: adminsTable.username,
        name: adminsTable.name,
        whatsapp: adminsTable.whatsapp,
        isActive: adminsTable.isActive,
        createdAt: adminsTable.createdAt,
      });
    res.status(201).json({ ...admin, resellerCount: 0 });
  } catch (err: any) {
    if (err.code === "23505") {
      res.status(409).json({ error: "Username sudah digunakan." });
    } else {
      res.status(500).json({ error: err.message });
    }
  }
});

// Update admin (toggle active, change password, name, whatsapp)
router.patch("/owner/admins/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "ID tidak valid." }); return; }

  const { isActive, password, name, whatsapp } = req.body;
  const updates: Record<string, any> = {};
  if (typeof isActive === "boolean") updates.isActive = isActive;
  if (name) updates.name = name.trim();
  if (whatsapp !== undefined) updates.whatsapp = whatsapp || null;
  if (password) {
    if (password.length < 6) { res.status(400).json({ error: "Password minimal 6 karakter." }); return; }
    updates.passwordHash = hashPassword(password);
  }

  if (Object.keys(updates).length === 0) {
    res.status(400).json({ error: "Tidak ada data yang diupdate." });
    return;
  }

  const [updated] = await db
    .update(adminsTable)
    .set(updates)
    .where(eq(adminsTable.id, id))
    .returning({
      id: adminsTable.id,
      username: adminsTable.username,
      name: adminsTable.name,
      whatsapp: adminsTable.whatsapp,
      isActive: adminsTable.isActive,
      createdAt: adminsTable.createdAt,
    });

  if (!updated) { res.status(404).json({ error: "Admin tidak ditemukan." }); return; }
  res.json(updated);
});

// Delete admin
router.delete("/owner/admins/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "ID tidak valid." }); return; }
  await db.delete(adminsTable).where(eq(adminsTable.id, id));
  res.sendStatus(204);
});

// All resellers with admin info
router.get("/owner/resellers", async (req, res): Promise<void> => {
  const resellers = await db
    .select({
      id: resellersTable.id,
      adminId: resellersTable.adminId,
      adminName: adminsTable.name,
      adminUsername: adminsTable.username,
      username: resellersTable.username,
      name: resellersTable.name,
      whatsapp: resellersTable.whatsapp,
      isActive: resellersTable.isActive,
      createdAt: resellersTable.createdAt,
    })
    .from(resellersTable)
    .leftJoin(adminsTable, eq(resellersTable.adminId, adminsTable.id))
    .orderBy(desc(resellersTable.createdAt));
  res.json(resellers);
});

// All orders with admin + reseller info
router.get("/owner/orders", async (req, res): Promise<void> => {
  const orders = await db
    .select({
      id: ordersTable.id,
      resellerId: ordersTable.resellerId,
      resellerName: resellersTable.name,
      resellerUsername: resellersTable.username,
      adminId: resellersTable.adminId,
      adminName: adminsTable.name,
      packageId: ordersTable.packageId,
      packageName: packagesTable.name,
      customerName: ordersTable.customerName,
      customerEmail: ordersTable.customerEmail,
      customerWhatsapp: ordersTable.customerWhatsapp,
      serverName: ordersTable.serverName,
      status: ordersTable.status,
      pterodactylServerId: ordersTable.pterodactylServerId,
      pterodactylServerUuid: ordersTable.pterodactylServerUuid,
      pterodactylUserPassword: ordersTable.pterodactylUserPassword,
      notes: ordersTable.notes,
      createdAt: ordersTable.createdAt,
    })
    .from(ordersTable)
    .innerJoin(packagesTable, eq(ordersTable.packageId, packagesTable.id))
    .leftJoin(resellersTable, eq(ordersTable.resellerId, resellersTable.id))
    .leftJoin(adminsTable, eq(resellersTable.adminId, adminsTable.id))
    .orderBy(desc(ordersTable.createdAt));
  res.json(orders);
});

// ── Sales Report ──────────────────────────────────────────────────────────────

router.get("/owner/sales-report", async (req, res): Promise<void> => {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  // Approved orders with package price info
  const sales = await db
    .select({
      id: ordersTable.id,
      customerName: ordersTable.customerName,
      customerEmail: ordersTable.customerEmail,
      customerWhatsapp: ordersTable.customerWhatsapp,
      serverName: ordersTable.serverName,
      packageId: ordersTable.packageId,
      packageName: packagesTable.name,
      packagePrice: packagesTable.pricePerMonth,
      resellerId: ordersTable.resellerId,
      resellerName: resellersTable.name,
      resellerUsername: resellersTable.username,
      adminName: adminsTable.name,
      notes: ordersTable.notes,
      createdAt: ordersTable.createdAt,
    })
    .from(ordersTable)
    .innerJoin(packagesTable, eq(ordersTable.packageId, packagesTable.id))
    .leftJoin(resellersTable, eq(ordersTable.resellerId, resellersTable.id))
    .leftJoin(adminsTable, eq(resellersTable.adminId, adminsTable.id))
    .where(eq(ordersTable.status, "approved"))
    .orderBy(desc(ordersTable.createdAt));

  // Summary stats
  const allApproved = sales;
  const monthSales = sales.filter((s) => new Date(s.createdAt) >= startOfMonth);
  const totalRevenue = allApproved.reduce((acc, s) => acc + (s.packagePrice ?? 0), 0);
  const monthRevenue = monthSales.reduce((acc, s) => acc + (s.packagePrice ?? 0), 0);

  // Top packages
  const pkgMap: Record<string, { name: string; count: number; revenue: number }> = {};
  for (const s of allApproved) {
    const key = s.packageName ?? "Unknown";
    if (!pkgMap[key]) pkgMap[key] = { name: key, count: 0, revenue: 0 };
    pkgMap[key].count++;
    pkgMap[key].revenue += s.packagePrice ?? 0;
  }
  const topPackages = Object.values(pkgMap).sort((a, b) => b.revenue - a.revenue).slice(0, 5);

  res.json({
    summary: {
      totalRevenue,
      monthRevenue,
      totalApproved: allApproved.length,
      monthApproved: monthSales.length,
    },
    topPackages,
    sales,
  });
});

// ── Create order directly (owner) ────────────────────────────────────────────

router.post("/owner/orders-new", async (req, res): Promise<void> => {
  const { packageId, customerName, customerEmail, customerWhatsapp, serverName, notes, resellerId } = req.body;

  if (!packageId || !customerName || !customerEmail || !serverName) {
    res.status(400).json({ error: "packageId, customerName, customerEmail, serverName wajib diisi." });
    return;
  }

  const [pkg] = await db.select().from(packagesTable).where(eq(packagesTable.id, Number(packageId)));
  if (!pkg || !pkg.isActive) { res.status(400).json({ error: "Paket tidak tersedia." }); return; }
  if (!pkg.eggId || !pkg.nodeId) { res.status(400).json({ error: "Paket belum dikonfigurasi egg/node Pterodactyl." }); return; }

  const finalResellerId = resellerId ? Number(resellerId) : null;

  const [order] = await db.insert(ordersTable).values({
    packageId: pkg.id, resellerId: finalResellerId,
    customerName: customerName.trim(), customerEmail: customerEmail.trim(),
    customerWhatsapp: customerWhatsapp || null,
    serverName: serverName.trim(), notes: notes || null, status: "pending",
  }).returning();

  try {
    const { user: pteroUser, password } = await getOrCreateUser(customerEmail.trim(), customerName.trim());
    const server = await createServer({
      name: serverName.trim(), userId: pteroUser.id,
      eggId: pkg.eggId, nodeId: pkg.nodeId,
      ramMb: pkg.ramMb, diskMb: pkg.diskMb,
      cpuPercent: pkg.cpuPercent, isUnlimited: pkg.isUnlimited,
    });
    await db.update(ordersTable).set({
      status: "approved", pterodactylServerId: server.id,
      pterodactylServerUuid: server.uuid, pterodactylUserPassword: password,
    }).where(eq(ordersTable.id, order.id));

    res.status(201).json({ orderId: order.id, serverUuid: server.uuid, password, packageName: pkg.name });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// ── Order Actions (Owner) ─────────────────────────────────────────────────────

const ownerPkgFields = {
  id: packagesTable.id,
  name: packagesTable.name,
  ramMb: packagesTable.ramMb,
  diskMb: packagesTable.diskMb,
  cpuPercent: packagesTable.cpuPercent,
  isUnlimited: packagesTable.isUnlimited,
  eggId: packagesTable.eggId,
  nodeId: packagesTable.nodeId,
};

// Approve order & create Pterodactyl server
router.post("/owner/orders/:id/approve", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "ID tidak valid." }); return; }

  const [order] = await db
    .select({
      id: ordersTable.id, status: ordersTable.status,
      customerEmail: ordersTable.customerEmail, customerName: ordersTable.customerName,
      serverName: ordersTable.serverName, package: ownerPkgFields,
    })
    .from(ordersTable)
    .innerJoin(packagesTable, eq(ordersTable.packageId, packagesTable.id))
    .where(eq(ordersTable.id, id));

  if (!order) { res.status(404).json({ error: "Pesanan tidak ditemukan." }); return; }
  if (order.status !== "pending") { res.status(400).json({ error: "Pesanan sudah diproses." }); return; }

  const pkg = order.package;
  if (!pkg.eggId || !pkg.nodeId) {
    res.status(400).json({ error: "Paket belum dikonfigurasi egg/node Pterodactyl." });
    return;
  }

  try {
    const { user: pteroUser, password } = await getOrCreateUser(order.customerEmail, order.customerName);
    const server = await createServer({
      name: order.serverName,
      userId: pteroUser.id,
      eggId: pkg.eggId,
      nodeId: pkg.nodeId,
      ramMb: pkg.ramMb,
      diskMb: pkg.diskMb,
      cpuPercent: pkg.cpuPercent,
      isUnlimited: pkg.isUnlimited,
    });

    await db.update(ordersTable).set({
      status: "approved",
      pterodactylServerId: server.id,
      pterodactylServerUuid: server.uuid,
      pterodactylUserPassword: password,
    }).where(eq(ordersTable.id, id));

    res.json({ success: true, serverId: server.id, uuid: server.uuid, password });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

// Reject order
router.post("/owner/orders/:id/reject", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "ID tidak valid." }); return; }
  const [updated] = await db.update(ordersTable).set({ status: "rejected" }).where(eq(ordersTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Pesanan tidak ditemukan." }); return; }
  res.json({ success: true });
});

// Delete order
router.delete("/owner/orders/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "ID tidak valid." }); return; }
  const deleted = await db.delete(ordersTable).where(eq(ordersTable.id, id)).returning();
  if (deleted.length === 0) { res.status(404).json({ error: "Pesanan tidak ditemukan." }); return; }
  res.sendStatus(204);
});

// ── Package Management ────────────────────────────────────────────────────────

// List all packages
router.get("/owner/packages", async (req, res): Promise<void> => {
  const packages = await db
    .select()
    .from(packagesTable)
    .orderBy(asc(packagesTable.pricePerMonth));
  res.json(packages);
});

// Create package
router.post("/owner/packages", async (req, res): Promise<void> => {
  const { name, description, ramMb, diskMb, cpuPercent, pricePerMonth, isUnlimited, eggId, nodeId } = req.body;
  if (!name || pricePerMonth == null || ramMb == null || diskMb == null || cpuPercent == null) {
    res.status(400).json({ error: "name, pricePerMonth, ramMb, diskMb, cpuPercent wajib diisi." });
    return;
  }
  const [pkg] = await db
    .insert(packagesTable)
    .values({
      name: name.trim(),
      description: description || null,
      ramMb: Number(ramMb),
      diskMb: Number(diskMb),
      cpuPercent: Number(cpuPercent),
      pricePerMonth: Number(pricePerMonth),
      isUnlimited: Boolean(isUnlimited),
      eggId: eggId ? Number(eggId) : 15,
      nodeId: nodeId ? Number(nodeId) : 2,
    })
    .returning();
  res.status(201).json(pkg);
});

// Update package
router.patch("/owner/packages/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "ID tidak valid." }); return; }

  const { name, description, ramMb, diskMb, cpuPercent, pricePerMonth, isUnlimited, isActive, eggId, nodeId } = req.body;
  const updates: Record<string, any> = {};
  if (name !== undefined) updates.name = name.trim();
  if (description !== undefined) updates.description = description || null;
  if (ramMb !== undefined) updates.ramMb = Number(ramMb);
  if (diskMb !== undefined) updates.diskMb = Number(diskMb);
  if (cpuPercent !== undefined) updates.cpuPercent = Number(cpuPercent);
  if (pricePerMonth !== undefined) updates.pricePerMonth = Number(pricePerMonth);
  if (isUnlimited !== undefined) updates.isUnlimited = Boolean(isUnlimited);
  if (isActive !== undefined) updates.isActive = Boolean(isActive);
  if (eggId !== undefined) updates.eggId = Number(eggId);
  if (nodeId !== undefined) updates.nodeId = Number(nodeId);

  if (Object.keys(updates).length === 0) {
    res.status(400).json({ error: "Tidak ada data yang diupdate." });
    return;
  }

  const [updated] = await db.update(packagesTable).set(updates).where(eq(packagesTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Paket tidak ditemukan." }); return; }
  res.json(updated);
});

// Delete package
router.delete("/owner/packages/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "ID tidak valid." }); return; }
  try {
    await db.delete(packagesTable).where(eq(packagesTable.id, id));
    res.sendStatus(204);
  } catch (err: any) {
    if (err.code === "23503") {
      res.status(409).json({ error: "Paket tidak bisa dihapus karena ada pesanan yang menggunakan paket ini." });
    } else {
      res.status(500).json({ error: err.message });
    }
  }
});

// ── Payment Methods CRUD ────────────────────────────────────────────────────────

router.get("/owner/payment-settings", async (req, res): Promise<void> => {
  const methods = await db.select().from(paymentMethodsTable).orderBy(asc(paymentMethodsTable.sortOrder), asc(paymentMethodsTable.id));
  res.json(methods);
});

router.post("/owner/payment-settings", async (req, res): Promise<void> => {
  const { type, name, accountInfo, qrisImageUrl, instructions, sortOrder } = req.body;
  if (!type || !name || !accountInfo) {
    res.status(400).json({ error: "type, name, dan accountInfo wajib diisi." }); return;
  }
  const [method] = await db.insert(paymentMethodsTable).values({
    type: type.trim(), name: name.trim(), accountInfo: accountInfo.trim(),
    qrisImageUrl: qrisImageUrl || null, instructions: instructions || null,
    sortOrder: sortOrder ?? 0, isActive: true,
  }).returning();
  res.status(201).json(method);
});

router.patch("/owner/payment-settings/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "ID tidak valid." }); return; }
  const { type, name, accountInfo, qrisImageUrl, instructions, isActive, sortOrder } = req.body;
  const updates: Record<string, any> = {};
  if (type !== undefined) updates.type = type;
  if (name !== undefined) updates.name = name;
  if (accountInfo !== undefined) updates.accountInfo = accountInfo;
  if (qrisImageUrl !== undefined) updates.qrisImageUrl = qrisImageUrl;
  if (instructions !== undefined) updates.instructions = instructions;
  if (isActive !== undefined) updates.isActive = isActive;
  if (sortOrder !== undefined) updates.sortOrder = sortOrder;
  const [updated] = await db.update(paymentMethodsTable).set(updates).where(eq(paymentMethodsTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Metode tidak ditemukan." }); return; }
  res.json(updated);
});

router.delete("/owner/payment-settings/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "ID tidak valid." }); return; }
  await db.delete(paymentMethodsTable).where(eq(paymentMethodsTable.id, id));
  res.json({ message: "Metode pembayaran dihapus." });
});

// ── Server & App Settings ──────────────────────────────────────────────────────

const ALLOWED_SETTINGS = [
  "pterodactyl_url",
  "default_egg_id",
  "default_node_id",
  "whatsapp_number",
  "site_name",
  "site_tagline",
];

router.get("/owner/app-settings", async (req, res): Promise<void> => {
  const rows = await db.select().from(settingsTable);
  const result: Record<string, string | null> = {};
  for (const key of ALLOWED_SETTINGS) {
    const row = rows.find((r) => r.key === key);
    result[key] = row?.value ?? null;
  }
  res.json(result);
});

router.patch("/owner/app-settings", async (req, res): Promise<void> => {
  const updates = req.body as Record<string, string | null>;
  const saved: Record<string, string | null> = {};
  for (const [key, value] of Object.entries(updates)) {
    if (!ALLOWED_SETTINGS.includes(key)) continue;
    const existing = await db.select().from(settingsTable).where(eq(settingsTable.key, key)).limit(1);
    if (existing.length > 0) {
      await db.update(settingsTable).set({ value: value ?? null, updatedAt: new Date() }).where(eq(settingsTable.key, key));
    } else {
      await db.insert(settingsTable).values({ key, value: value ?? null });
    }
    saved[key] = value ?? null;
  }
  res.json({ message: "Pengaturan disimpan.", saved });
});

// ── Reset admin password ───────────────────────────────────────────────────────

// Reset admin password
router.post("/owner/admins/:id/reset-password", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "ID tidak valid." }); return; }
  const { password } = req.body;
  if (!password || password.length < 6) {
    res.status(400).json({ error: "Password minimal 6 karakter." });
    return;
  }
  const [updated] = await db
    .update(adminsTable)
    .set({ passwordHash: hashPassword(password) })
    .where(eq(adminsTable.id, id))
    .returning({ id: adminsTable.id, username: adminsTable.username });
  if (!updated) { res.status(404).json({ error: "Admin tidak ditemukan." }); return; }
  res.json({ message: "Password berhasil direset." });
});

export default router;
