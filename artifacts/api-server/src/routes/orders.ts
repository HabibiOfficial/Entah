import { Router, type IRouter } from "express";
import { db, ordersTable, packagesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  CreateOrderBody,
  GetOrderParams,
  GetOrderResponse,
  ListOrdersResponse,
} from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import { getOrCreateUser, createServer } from "../lib/pterodactyl";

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
  resellerId: ordersTable.resellerId,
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

router.get("/orders", async (req, res): Promise<void> => {
  const orders = await db
    .select({ ...orderFields, package: pkgFields })
    .from(ordersTable)
    .innerJoin(packagesTable, eq(ordersTable.packageId, packagesTable.id))
    .orderBy(ordersTable.createdAt);

  res.json(ListOrdersResponse.parse(orders));
});

router.post("/orders", async (req, res): Promise<void> => {
  const parsed = CreateOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [pkg] = await db
    .select()
    .from(packagesTable)
    .where(eq(packagesTable.id, parsed.data.packageId));

  if (!pkg || !pkg.isActive) {
    res.status(400).json({ error: "Paket tidak tersedia" });
    return;
  }

  // Optional auth: ambil resellerId dari token jika ada, null untuk publik
  let resellerId: number | null = null;
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith("Bearer ")) {
    try {
      const jwt = await import("jsonwebtoken");
      const payload = jwt.default.verify(authHeader.slice(7), process.env.JWT_SECRET || "habibi-reseller-secret-key-2026") as any;
      if (payload?.id) resellerId = payload.id;
    } catch { /* no auth, continue as public */ }
  }
  const [order] = await db
    .insert(ordersTable)
    .values({ ...parsed.data, status: "pending", resellerId })
    .returning();

  // Coba buat server Pterodactyl otomatis
  if (pkg.eggId && pkg.nodeId) {
    try {
      const { user: pteroUser, password } = await getOrCreateUser(
        parsed.data.customerEmail,
        parsed.data.customerName
      );

      const server = await createServer({
        name: parsed.data.serverName,
        userId: pteroUser.id,
        eggId: pkg.eggId,
        nodeId: pkg.nodeId,
        ramMb: pkg.ramMb,
        diskMb: pkg.diskMb,
        cpuPercent: pkg.cpuPercent,
        isUnlimited: pkg.isUnlimited,
      });

      // Update order jadi approved + simpan info server
      await db
        .update(ordersTable)
        .set({
          status: "approved",
          pterodactylServerId: server.id,
          pterodactylServerUuid: server.uuid,
          pterodactylUserPassword: password,
        })
        .where(eq(ordersTable.id, order.id));
    } catch (err: any) {
      req.log.error({ err }, "Auto-create Pterodactyl server failed, leaving as pending");
      // Biarkan pending, admin bisa approve manual
    }
  }

  // Ambil data order terbaru (bisa sudah approved atau masih pending)
  const [fullOrder] = await db
    .select({ ...orderFields, package: pkgFields })
    .from(ordersTable)
    .innerJoin(packagesTable, eq(ordersTable.packageId, packagesTable.id))
    .where(eq(ordersTable.id, order.id));

  res.status(201).json(GetOrderResponse.parse(fullOrder));
});

router.get("/reseller/servers", requireAuth, async (req, res): Promise<void> => {
  const resellerId = (req as any).reseller?.id;
  if (!resellerId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const servers = await db
    .select({ ...orderFields, package: pkgFields })
    .from(ordersTable)
    .innerJoin(packagesTable, eq(ordersTable.packageId, packagesTable.id))
    .where(eq(ordersTable.resellerId, resellerId))
    .orderBy(desc(ordersTable.createdAt));

  res.json(servers);
});

router.get("/orders/:id", async (req, res): Promise<void> => {
  const params = GetOrderParams.safeParse(req.params);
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

  res.json(GetOrderResponse.parse(order));
});

export default router;
