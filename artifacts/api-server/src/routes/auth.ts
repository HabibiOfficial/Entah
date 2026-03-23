import { Router, type IRouter } from "express";
import { db, resellersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { hashPassword, verifyPassword, signToken, requireAuth } from "../lib/auth";

const router: IRouter = Router();

router.post("/auth/login", async (req, res): Promise<void> => {
  const { username, password } = req.body;
  if (!username || !password) {
    res.status(400).json({ error: "Username dan password wajib diisi." });
    return;
  }

  const [reseller] = await db
    .select()
    .from(resellersTable)
    .where(eq(resellersTable.username, username.trim().toLowerCase()));

  if (!reseller) {
    res.status(401).json({ error: "Username atau password salah." });
    return;
  }
  if (!reseller.isActive) {
    res.status(403).json({ error: "Akun reseller Anda telah dinonaktifkan. Hubungi admin." });
    return;
  }
  if (!verifyPassword(password, reseller.passwordHash)) {
    res.status(401).json({ error: "Username atau password salah." });
    return;
  }

  const { passwordHash: _, ...resellerPublic } = reseller;
  const token = signToken(resellerPublic);

  res.json({
    token,
    reseller: resellerPublic,
  });
});

router.get("/auth/me", requireAuth, async (req, res): Promise<void> => {
  const resellerFromToken = (req as any).reseller;
  const [reseller] = await db
    .select()
    .from(resellersTable)
    .where(eq(resellersTable.id, resellerFromToken.id));

  if (!reseller || !reseller.isActive) {
    res.status(401).json({ error: "Akun tidak valid." });
    return;
  }

  const { passwordHash: _, ...resellerPublic } = reseller;
  res.json({ reseller: resellerPublic });
});

router.post("/auth/logout", (req, res): void => {
  res.json({ message: "Berhasil logout." });
});

export default router;
