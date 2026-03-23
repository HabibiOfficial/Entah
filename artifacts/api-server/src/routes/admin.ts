import { Router, type IRouter } from "express";
import { db, packagesTable, ordersTable, resellersTable, adminsTable } from "@workspace/db";
import { eq, count, asc, desc, inArray } from "drizzle-orm";
import { hashPassword, verifyPassword } from "../lib/auth";
import { requireAdminAuth } from "../lib/adminAuth";
import {
  AdminListPackagesResponse,
  AdminCreatePackageBody,
  AdminUpdatePackageParams,
  AdminUpdatePackageBody,
  AdminUpdatePackageResponse,
  AdminDeletePackageParams,
  AdminApproveOrderParams,
  AdminApproveOrderResponse,
  AdminRejectOrderParams,
  AdminRejectOrderResponse,
} from "@workspace/api-zod";
import { listNodes, listAllEggs, getOrCreateUser, createServer } from "../lib/pterodactyl";

const router: IRouter = Router();

// All routes require admin JWT
router.use("/admin", requireAdminAuth);

// ── Helper: get reseller IDs belonging to this admin ─────────
async function getAdminResellerIds(adminId: number): Promise<number[]> {
  const rows = await db
    .select({ id: resellersTable.id })
    .from(resellersTable)
    .where(eq(resellersTable.adminId, adminId));
  return rows.map((r) => r.id);
}

const pkgFields = {
  id: packagesTable.id,
  name: packagesTable.name,
  description: packagesTable.description,
  ramMb: packagesTable.ramMb,
  diskMb: packagesTable.diskMb,
  cpuPercent: packagesTable.cpuPercent,
  pricePerMonth: packagesTable.pricePerMonth,
  isUnlimited: packagesTable.isUnlimited,
  isActive: packagesTable.isActive,
  eggId: packagesTable.eggId,
  nodeId: packagesTable.nodeId,
  createdAt: packagesTable.createdAt,
};

// ── Packages (global — all admins share same packages) ───────

router.get("/admin/packages", async (req, res): Promise<void> => {
  const packages = await db.select().from(packagesTable).orderBy(asc(packagesTable.isUnlimited), asc(packagesTable.ramMb));
  res.json(AdminListPackagesResponse.parse(packages));
});

router.post("/admin/packages", async (req, res): Promise<void> => {
  const parsed = AdminCreatePackageBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [pkg] = await db.insert(packagesTable).values(parsed.data).returning();
  res.status(201).json(AdminListPackagesResponse.parse([pkg])[0]);
});

router.patch("/admin/packages/:id", async (req, res): Promise<void> => {
  const params = AdminUpdatePackageParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const parsed = AdminUpdatePackageBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const [pkg] = await db.update(packagesTable).set(parsed.data).where(eq(packagesTable.id, params.data.id)).returning();
  if (!pkg) { res.status(404).json({ error: "Paket tidak ditemukan" }); return; }
  res.json(AdminUpdatePackageResponse.parse(pkg));
});

router.delete("/admin/packages/:id", async (req, res): Promise<void> => {
  const params = AdminDeletePackageParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  await db.delete(packagesTable).where(eq(packagesTable.id, params.data.id));
  res.sendStatus(204);
});

// ── Orders (filtered by admin's resellers) ───────────────────

router.get("/admin/orders-full", async (req, res): Promise<void> => {
  const adminId = (req as any).admin.id;
  const resellerIds = await getAdminResellerIds(adminId);

  const query = db
    .select({
      id: ordersTable.id,
      resellerId: ordersTable.resellerId,
      resellerName: resellersTable.name,
      resellerUsername: resellersTable.username,
      packageId: ordersTable.packageId,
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
      package: pkgFields,
    })
    .from(ordersTable)
    .innerJoin(packagesTable, eq(ordersTable.packageId, packagesTable.id))
    .leftJoin(resellersTable, eq(ordersTable.resellerId, resellersTable.id))
    .orderBy(desc(ordersTable.createdAt));

  // Filter: show orders belonging to this admin's resellers OR orders with no reseller
  const orders = await query;
  const filtered = orders.filter(
    (o) => o.resellerId === null || resellerIds.includes(o.resellerId!)
  );

  res.json(filtered);
});

router.delete("/admin/orders/:id", async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "ID tidak valid" }); return; }
  const deleted = await db.delete(ordersTable).where(eq(ordersTable.id, id)).returning();
  if (deleted.length === 0) { res.status(404).json({ error: "Order tidak ditemukan" }); return; }
  res.sendStatus(204);
});

router.post("/admin/orders/:id/approve", async (req, res): Promise<void> => {
  const params = AdminApproveOrderParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [order] = await db
    .select({ id: ordersTable.id, status: ordersTable.status, customerEmail: ordersTable.customerEmail, customerName: ordersTable.customerName, serverName: ordersTable.serverName, package: pkgFields })
    .from(ordersTable)
    .innerJoin(packagesTable, eq(ordersTable.packageId, packagesTable.id))
    .where(eq(ordersTable.id, params.data.id));

  if (!order) { res.status(404).json({ error: "Order tidak ditemukan" }); return; }
  if (order.status !== "pending") { res.status(400).json({ error: "Order sudah diproses" }); return; }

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
    }).where(eq(ordersTable.id, params.data.id));

    const [fullOrder] = await db
      .select({ id: ordersTable.id, status: ordersTable.status, pterodactylServerId: ordersTable.pterodactylServerId, pterodactylServerUuid: ordersTable.pterodactylServerUuid, pterodactylUserPassword: ordersTable.pterodactylUserPassword, package: pkgFields, customerName: ordersTable.customerName, customerEmail: ordersTable.customerEmail, serverName: ordersTable.serverName })
      .from(ordersTable)
      .innerJoin(packagesTable, eq(ordersTable.packageId, packagesTable.id))
      .where(eq(ordersTable.id, params.data.id));

    res.json(AdminApproveOrderResponse.parse(fullOrder));
  } catch (err: any) {
    req.log.error({ err }, "Failed to create Pterodactyl server");
    res.status(400).json({ error: err.message });
  }
});

router.post("/admin/orders/:id/reject", async (req, res): Promise<void> => {
  const params = AdminRejectOrderParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [updated] = await db.update(ordersTable).set({ status: "rejected" }).where(eq(ordersTable.id, params.data.id)).returning();
  if (!updated) { res.status(404).json({ error: "Order tidak ditemukan" }); return; }

  const [fullOrder] = await db
    .select({ id: ordersTable.id, status: ordersTable.status, pterodactylServerId: ordersTable.pterodactylServerId, pterodactylServerUuid: ordersTable.pterodactylServerUuid, pterodactylUserPassword: ordersTable.pterodactylUserPassword, package: pkgFields, customerName: ordersTable.customerName, customerEmail: ordersTable.customerEmail, serverName: ordersTable.serverName })
    .from(ordersTable)
    .innerJoin(packagesTable, eq(ordersTable.packageId, packagesTable.id))
    .where(eq(ordersTable.id, updated.id));

  res.json(AdminRejectOrderResponse.parse(fullOrder));
});

// ── Create order directly (admin) ────────────────────────────

router.post("/admin/orders-new", async (req, res): Promise<void> => {
  const adminId = (req as any).admin.id;
  const { packageId, customerName, customerEmail, customerWhatsapp, serverName, notes, resellerId } = req.body;

  if (!packageId || !customerName || !customerEmail || !serverName) {
    res.status(400).json({ error: "packageId, customerName, customerEmail, serverName wajib diisi." });
    return;
  }

  const [pkg] = await db.select().from(packagesTable).where(eq(packagesTable.id, Number(packageId)));
  if (!pkg || !pkg.isActive) { res.status(400).json({ error: "Paket tidak tersedia." }); return; }
  if (!pkg.eggId || !pkg.nodeId) { res.status(400).json({ error: "Paket belum dikonfigurasi egg/node Pterodactyl." }); return; }

  // Jika resellerId diisi, pastikan milik admin ini
  let finalResellerId: number | null = null;
  if (resellerId) {
    const [rs] = await db.select({ id: resellersTable.id, adminId: resellersTable.adminId })
      .from(resellersTable).where(eq(resellersTable.id, Number(resellerId)));
    if (!rs || rs.adminId !== adminId) {
      res.status(403).json({ error: "Reseller tidak ditemukan atau bukan milik admin ini." }); return;
    }
    finalResellerId = rs.id;
  }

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

    const [full] = await db.select({ ...pkgFields }).from(packagesTable).where(eq(packagesTable.id, pkg.id));
    res.status(201).json({ orderId: order.id, serverUuid: server.uuid, password, packageName: pkg.name });
  } catch (err: any) {
    req.log.error({ err }, "Failed to create server for admin order");
    res.status(400).json({ error: err.message });
  }
});

// ── Stats (admin's own data) ──────────────────────────────────

router.get("/admin/stats", async (req, res): Promise<void> => {
  const adminId = (req as any).admin.id;
  const resellerIds = await getAdminResellerIds(adminId);

  const allOrders = await db
    .select({ status: ordersTable.status })
    .from(ordersTable)
    .where(
      resellerIds.length > 0
        ? inArray(ordersTable.resellerId, resellerIds)
        : eq(ordersTable.id, -1) // no match if no resellers
    );

  const total = allOrders.length;
  const pending  = allOrders.filter((o) => o.status === "pending").length;
  const approved = allOrders.filter((o) => o.status === "approved").length;
  const rejected = allOrders.filter((o) => o.status === "rejected").length;

  const [[totalPkg], [activePkg], [totalResellers], [activeResellers]] = await Promise.all([
    db.select({ count: count() }).from(packagesTable),
    db.select({ count: count() }).from(packagesTable).where(eq(packagesTable.isActive, true)),
    db.select({ count: count() }).from(resellersTable).where(eq(resellersTable.adminId, adminId)),
    db.select({ count: count() }).from(resellersTable).where(eq(resellersTable.adminId, adminId)).where(eq(resellersTable.isActive, true)),
  ]);

  res.json({
    totalOrders: total,
    pendingOrders: pending,
    approvedOrders: approved,
    rejectedOrders: rejected,
    totalPackages: totalPkg.count,
    activePackages: activePkg.count,
    totalResellers: totalResellers.count,
    activeResellers: activeResellers.count,
  });
});

// ── Pterodactyl info ──────────────────────────────────────────

router.get("/admin/pterodactyl/nodes", async (req, res): Promise<void> => {
  try { res.json(await listNodes()); }
  catch (err: any) { res.status(500).json({ error: err.message }); }
});

router.get("/admin/pterodactyl/eggs", async (req, res): Promise<void> => {
  try { res.json(await listAllEggs()); }
  catch (err: any) { res.status(500).json({ error: err.message }); }
});

// ── Reseller Management (filtered by this admin) ──────────────

router.get("/admin/resellers", async (req, res): Promise<void> => {
  const adminId = (req as any).admin.id;
  const resellers = await db
    .select({
      id: resellersTable.id,
      username: resellersTable.username,
      name: resellersTable.name,
      whatsapp: resellersTable.whatsapp,
      isActive: resellersTable.isActive,
      createdAt: resellersTable.createdAt,
    })
    .from(resellersTable)
    .where(eq(resellersTable.adminId, adminId))
    .orderBy(asc(resellersTable.createdAt));
  res.json(resellers);
});

router.post("/admin/resellers", async (req, res): Promise<void> => {
  const adminId = (req as any).admin.id;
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
    const [reseller] = await db
      .insert(resellersTable)
      .values({
        adminId,
        username: username.trim().toLowerCase(),
        passwordHash: hashPassword(password),
        name: name.trim(),
        whatsapp: whatsapp || null,
      })
      .returning({
        id: resellersTable.id,
        username: resellersTable.username,
        name: resellersTable.name,
        whatsapp: resellersTable.whatsapp,
        isActive: resellersTable.isActive,
        createdAt: resellersTable.createdAt,
      });
    res.status(201).json(reseller);
  } catch (err: any) {
    if (err.code === "23505") {
      res.status(409).json({ error: "Username sudah digunakan." });
    } else {
      res.status(500).json({ error: err.message });
    }
  }
});

router.patch("/admin/resellers/:id", async (req, res): Promise<void> => {
  const adminId = (req as any).admin.id;
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "ID tidak valid." }); return; }

  // Verify this reseller belongs to this admin
  const [existing] = await db.select({ adminId: resellersTable.adminId }).from(resellersTable).where(eq(resellersTable.id, id));
  if (!existing || existing.adminId !== adminId) {
    res.status(403).json({ error: "Reseller tidak ditemukan atau bukan milik admin ini." });
    return;
  }

  const { isActive, password, name, whatsapp } = req.body;
  const updates: Record<string, any> = {};
  if (typeof isActive === "boolean") updates.isActive = isActive;
  if (name) updates.name = name.trim();
  if (whatsapp !== undefined) updates.whatsapp = whatsapp || null;
  if (password) {
    if (password.length < 6) { res.status(400).json({ error: "Password minimal 6 karakter." }); return; }
    updates.passwordHash = hashPassword(password);
  }

  if (Object.keys(updates).length === 0) { res.status(400).json({ error: "Tidak ada data yang diupdate." }); return; }

  const [updated] = await db
    .update(resellersTable)
    .set(updates)
    .where(eq(resellersTable.id, id))
    .returning({ id: resellersTable.id, username: resellersTable.username, name: resellersTable.name, whatsapp: resellersTable.whatsapp, isActive: resellersTable.isActive, createdAt: resellersTable.createdAt });

  if (!updated) { res.status(404).json({ error: "Reseller tidak ditemukan." }); return; }
  res.json(updated);
});

router.delete("/admin/resellers/:id", async (req, res): Promise<void> => {
  const adminId = (req as any).admin.id;
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "ID tidak valid." }); return; }

  const [existing] = await db.select({ adminId: resellersTable.adminId }).from(resellersTable).where(eq(resellersTable.id, id));
  if (!existing || existing.adminId !== adminId) {
    res.status(403).json({ error: "Reseller tidak ditemukan atau bukan milik admin ini." });
    return;
  }

  await db.delete(resellersTable).where(eq(resellersTable.id, id));
  res.sendStatus(204);
});

export default router;
