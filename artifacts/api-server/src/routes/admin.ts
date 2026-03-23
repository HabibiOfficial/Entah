import { Router, type IRouter } from "express";
import { db, packagesTable, ordersTable } from "@workspace/db";
import { eq, count, asc } from "drizzle-orm";
import {
  AdminListPackagesResponse,
  AdminCreatePackageBody,
  AdminUpdatePackageParams,
  AdminUpdatePackageBody,
  AdminUpdatePackageResponse,
  AdminDeletePackageParams,
  AdminListOrdersResponse,
  AdminApproveOrderParams,
  AdminApproveOrderResponse,
  AdminRejectOrderParams,
  AdminRejectOrderResponse,
  AdminGetStatsResponse,
  AdminListNodesResponse,
  AdminListEggsResponse,
} from "@workspace/api-zod";
import { listNodes, listAllEggs, getOrCreateUser, createServer } from "../lib/pterodactyl";

const router: IRouter = Router();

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

const orderFields = {
  id: ordersTable.id,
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
};

router.get("/admin/packages", async (req, res): Promise<void> => {
  const packages = await db.select().from(packagesTable).orderBy(asc(packagesTable.isUnlimited), asc(packagesTable.ramMb));
  res.json(AdminListPackagesResponse.parse(packages));
});

router.post("/admin/packages", async (req, res): Promise<void> => {
  const parsed = AdminCreatePackageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [pkg] = await db.insert(packagesTable).values(parsed.data).returning();
  res.status(201).json(AdminListPackagesResponse.parse([pkg])[0]);
});

router.patch("/admin/packages/:id", async (req, res): Promise<void> => {
  const params = AdminUpdatePackageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = AdminUpdatePackageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [pkg] = await db
    .update(packagesTable)
    .set(parsed.data)
    .where(eq(packagesTable.id, params.data.id))
    .returning();
  if (!pkg) {
    res.status(404).json({ error: "Paket tidak ditemukan" });
    return;
  }
  res.json(AdminUpdatePackageResponse.parse(pkg));
});

router.delete("/admin/packages/:id", async (req, res): Promise<void> => {
  const params = AdminDeletePackageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  await db.delete(packagesTable).where(eq(packagesTable.id, params.data.id));
  res.sendStatus(204);
});

router.get("/admin/orders", async (req, res): Promise<void> => {
  const orders = await db
    .select({ ...orderFields, package: pkgFields })
    .from(ordersTable)
    .innerJoin(packagesTable, eq(ordersTable.packageId, packagesTable.id))
    .orderBy(ordersTable.createdAt);
  res.json(AdminListOrdersResponse.parse(orders));
});

router.post("/admin/orders/:id/approve", async (req, res): Promise<void> => {
  const params = AdminApproveOrderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [order] = await db
    .select({ ...orderFields, package: pkgFields })
    .from(ordersTable)
    .innerJoin(packagesTable, eq(ordersTable.packageId, packagesTable.id))
    .where(eq(ordersTable.id, params.data.id));

  if (!order) {
    res.status(404).json({ error: "Order tidak ditemukan" });
    return;
  }
  if (order.status !== "pending") {
    res.status(400).json({ error: "Order sudah diproses" });
    return;
  }

  const pkg = order.package;
  if (!pkg.eggId || !pkg.nodeId) {
    res.status(400).json({ error: "Paket belum dikonfigurasi egg/node Pterodactyl. Silakan update paket terlebih dahulu." });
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

    const [updated] = await db
      .update(ordersTable)
      .set({
        status: "approved",
        pterodactylServerId: server.id,
        pterodactylServerUuid: server.uuid,
        pterodactylUserPassword: password,
      })
      .where(eq(ordersTable.id, params.data.id))
      .returning();

    const [fullOrder] = await db
      .select({ ...orderFields, package: pkgFields })
      .from(ordersTable)
      .innerJoin(packagesTable, eq(ordersTable.packageId, packagesTable.id))
      .where(eq(ordersTable.id, updated.id));

    res.json(AdminApproveOrderResponse.parse(fullOrder));
  } catch (err: any) {
    req.log.error({ err }, "Failed to create Pterodactyl server");
    res.status(400).json({ error: err.message });
  }
});

router.post("/admin/orders/:id/reject", async (req, res): Promise<void> => {
  const params = AdminRejectOrderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [updated] = await db
    .update(ordersTable)
    .set({ status: "rejected" })
    .where(eq(ordersTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Order tidak ditemukan" });
    return;
  }

  const [fullOrder] = await db
    .select({ ...orderFields, package: pkgFields })
    .from(ordersTable)
    .innerJoin(packagesTable, eq(ordersTable.packageId, packagesTable.id))
    .where(eq(ordersTable.id, updated.id));

  res.json(AdminRejectOrderResponse.parse(fullOrder));
});

router.get("/admin/stats", async (req, res): Promise<void> => {
  const [totalOrders] = await db.select({ count: count() }).from(ordersTable);
  const [pendingOrders] = await db.select({ count: count() }).from(ordersTable).where(eq(ordersTable.status, "pending"));
  const [approvedOrders] = await db.select({ count: count() }).from(ordersTable).where(eq(ordersTable.status, "approved"));
  const [rejectedOrders] = await db.select({ count: count() }).from(ordersTable).where(eq(ordersTable.status, "rejected"));
  const [totalPackages] = await db.select({ count: count() }).from(packagesTable);
  const [activePackages] = await db.select({ count: count() }).from(packagesTable).where(eq(packagesTable.isActive, true));

  res.json(
    AdminGetStatsResponse.parse({
      totalOrders: totalOrders.count,
      pendingOrders: pendingOrders.count,
      approvedOrders: approvedOrders.count,
      rejectedOrders: rejectedOrders.count,
      totalPackages: totalPackages.count,
      activePackages: activePackages.count,
    })
  );
});

router.get("/admin/pterodactyl/nodes", async (req, res): Promise<void> => {
  try {
    const nodes = await listNodes();
    res.json(AdminListNodesResponse.parse(nodes));
  } catch (err: any) {
    req.log.error({ err }, "Failed to fetch Pterodactyl nodes");
    res.status(500).json({ error: err.message });
  }
});

router.get("/admin/pterodactyl/eggs", async (req, res): Promise<void> => {
  try {
    const eggs = await listAllEggs();
    res.json(AdminListEggsResponse.parse(eggs));
  } catch (err: any) {
    req.log.error({ err }, "Failed to fetch Pterodactyl eggs");
    res.status(500).json({ error: err.message });
  }
});

export default router;
