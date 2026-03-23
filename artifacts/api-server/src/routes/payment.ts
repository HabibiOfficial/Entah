import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { paymentMethodsTable } from "@workspace/db";
import { eq, asc } from "drizzle-orm";

const router: IRouter = Router();

// ── Public: get active payment methods ───────────────────────────────────────
router.get("/payment-settings", async (req, res): Promise<void> => {
  const methods = await db
    .select()
    .from(paymentMethodsTable)
    .where(eq(paymentMethodsTable.isActive, true))
    .orderBy(asc(paymentMethodsTable.sortOrder), asc(paymentMethodsTable.id));
  res.json(methods);
});

export default router;
