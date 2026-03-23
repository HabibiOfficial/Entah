import { Router, type IRouter } from "express";
import { db, productsTable } from "@workspace/db";
import { eq, asc } from "drizzle-orm";
import { requireOwnerAuth } from "../lib/adminAuth";

const router: IRouter = Router();

// ── Public ─────────────────────────────────────────────────────────────────────

router.get("/products", async (req, res): Promise<void> => {
  const products = await db
    .select()
    .from(productsTable)
    .where(eq(productsTable.isActive, true))
    .orderBy(asc(productsTable.sortOrder), asc(productsTable.id));
  res.json(products);
});

// ── Owner (protected) ──────────────────────────────────────────────────────────

router.get("/owner/products", requireOwnerAuth, async (req, res): Promise<void> => {
  const products = await db
    .select()
    .from(productsTable)
    .orderBy(asc(productsTable.sortOrder), asc(productsTable.id));
  res.json(products);
});

router.post("/owner/products", requireOwnerAuth, async (req, res): Promise<void> => {
  const { name, description, category, price, iconEmoji, badge, features, sortOrder } = req.body;
  if (!name || price === undefined || price === null) {
    res.status(400).json({ error: "name dan price wajib diisi." });
    return;
  }
  const [product] = await db.insert(productsTable).values({
    name: name.trim(),
    description: description?.trim() || null,
    category: category || "other",
    price: Number(price),
    iconEmoji: iconEmoji?.trim() || null,
    badge: badge?.trim() || null,
    features: Array.isArray(features) ? features.filter(Boolean) : [],
    isActive: true,
    sortOrder: sortOrder !== undefined ? Number(sortOrder) : 0,
  }).returning();
  res.status(201).json(product);
});

router.patch("/owner/products/:id", requireOwnerAuth, async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "ID tidak valid." }); return; }

  const { name, description, category, price, iconEmoji, badge, features, isActive, sortOrder } = req.body;
  const updates: Record<string, any> = {};
  if (name !== undefined) updates.name = name.trim();
  if (description !== undefined) updates.description = description?.trim() || null;
  if (category !== undefined) updates.category = category;
  if (price !== undefined) updates.price = Number(price);
  if (iconEmoji !== undefined) updates.iconEmoji = iconEmoji?.trim() || null;
  if (badge !== undefined) updates.badge = badge?.trim() || null;
  if (features !== undefined) updates.features = Array.isArray(features) ? features.filter(Boolean) : [];
  if (isActive !== undefined) updates.isActive = Boolean(isActive);
  if (sortOrder !== undefined) updates.sortOrder = Number(sortOrder);

  if (Object.keys(updates).length === 0) {
    res.status(400).json({ error: "Tidak ada data yang diupdate." });
    return;
  }

  const [updated] = await db.update(productsTable).set(updates).where(eq(productsTable.id, id)).returning();
  if (!updated) { res.status(404).json({ error: "Produk tidak ditemukan." }); return; }
  res.json(updated);
});

router.delete("/owner/products/:id", requireOwnerAuth, async (req, res): Promise<void> => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "ID tidak valid." }); return; }
  await db.delete(productsTable).where(eq(productsTable.id, id));
  res.sendStatus(204);
});

export default router;
