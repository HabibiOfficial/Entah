import { Router, type IRouter } from "express";
import healthRouter from "./health";
import packagesRouter from "./packages";
import ordersRouter from "./orders";
import adminRouter from "./admin";
import authRouter from "./auth";
import adminAuthRouter from "./adminAuth";
import ownerRouter from "./owner";
import paymentRouter from "./payment";
import productsRouter from "./products";
import { db, settingsTable } from "@workspace/db";
import { inArray } from "drizzle-orm";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(adminAuthRouter);
router.use(packagesRouter);
router.use(ordersRouter);
router.use(adminRouter);
router.use(ownerRouter);
router.use(paymentRouter);
router.use(productsRouter);

const PUBLIC_KEYS = ["whatsapp_number", "site_name", "site_description"];

router.get("/site-settings", async (_req, res): Promise<void> => {
  const rows = await db.select().from(settingsTable).where(inArray(settingsTable.key, PUBLIC_KEYS));
  const result: Record<string, string> = {};
  for (const row of rows) result[row.key] = row.value;
  res.json(result);
});

export default router;
