import { Router, type IRouter } from "express";
import { db, packagesTable } from "@workspace/db";
import { eq, asc } from "drizzle-orm";
import {
  ListPackagesResponse,
  GetPackageParams,
  GetPackageResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/packages", async (req, res): Promise<void> => {
  const packages = await db
    .select()
    .from(packagesTable)
    .where(eq(packagesTable.isActive, true))
    .orderBy(asc(packagesTable.isUnlimited), asc(packagesTable.ramMb));
  res.json(ListPackagesResponse.parse(packages));
});

router.get("/packages/:id", async (req, res): Promise<void> => {
  const params = GetPackageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [pkg] = await db
    .select()
    .from(packagesTable)
    .where(eq(packagesTable.id, params.data.id));

  if (!pkg) {
    res.status(404).json({ error: "Package tidak ditemukan" });
    return;
  }

  res.json(GetPackageResponse.parse(pkg));
});

export default router;
