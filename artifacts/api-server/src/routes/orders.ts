import { Router, type IRouter } from "express";
import { db, ordersTable, packagesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  CreateOrderBody,
  GetOrderParams,
  GetOrderResponse,
  ListOrdersResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/orders", async (req, res): Promise<void> => {
  const orders = await db
    .select({
      id: ordersTable.id,
      packageId: ordersTable.packageId,
      customerName: ordersTable.customerName,
      customerEmail: ordersTable.customerEmail,
      customerWhatsapp: ordersTable.customerWhatsapp,
      serverName: ordersTable.serverName,
      status: ordersTable.status,
      pterodactylServerId: ordersTable.pterodactylServerId,
      pterodactylServerUuid: ordersTable.pterodactylServerUuid,
      notes: ordersTable.notes,
      createdAt: ordersTable.createdAt,
      package: {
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
      },
    })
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

  const [order] = await db
    .insert(ordersTable)
    .values({
      ...parsed.data,
      status: "pending",
    })
    .returning();

  const [fullOrder] = await db
    .select({
      id: ordersTable.id,
      packageId: ordersTable.packageId,
      customerName: ordersTable.customerName,
      customerEmail: ordersTable.customerEmail,
      customerWhatsapp: ordersTable.customerWhatsapp,
      serverName: ordersTable.serverName,
      status: ordersTable.status,
      pterodactylServerId: ordersTable.pterodactylServerId,
      pterodactylServerUuid: ordersTable.pterodactylServerUuid,
      notes: ordersTable.notes,
      createdAt: ordersTable.createdAt,
      package: {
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
      },
    })
    .from(ordersTable)
    .innerJoin(packagesTable, eq(ordersTable.packageId, packagesTable.id))
    .where(eq(ordersTable.id, order.id));

  res.status(201).json(GetOrderResponse.parse(fullOrder));
});

router.get("/orders/:id", async (req, res): Promise<void> => {
  const params = GetOrderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [order] = await db
    .select({
      id: ordersTable.id,
      packageId: ordersTable.packageId,
      customerName: ordersTable.customerName,
      customerEmail: ordersTable.customerEmail,
      customerWhatsapp: ordersTable.customerWhatsapp,
      serverName: ordersTable.serverName,
      status: ordersTable.status,
      pterodactylServerId: ordersTable.pterodactylServerId,
      pterodactylServerUuid: ordersTable.pterodactylServerUuid,
      notes: ordersTable.notes,
      createdAt: ordersTable.createdAt,
      package: {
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
      },
    })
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
