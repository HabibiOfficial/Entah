import { Router, type IRouter } from "express";
import { db, adminsTable, resellersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { hashPassword, verifyPassword } from "../lib/auth";
import { signAdminToken, verifyAdminToken, checkOwnerPassword, signOwnerToken, requireAdminAuth } from "../lib/adminAuth";

const router: IRouter = Router();

// Admin login
router.post("/admin-auth/login", async (req, res): Promise<void> => {
  const { username, password } = req.body;
  if (!username || !password) {
    res.status(400).json({ error: "Username dan password wajib diisi." });
    return;
  }

  const [admin] = await db
    .select()
    .from(adminsTable)
    .where(eq(adminsTable.username, username.trim().toLowerCase()));

  if (!admin) {
    res.status(401).json({ error: "Username atau password salah." });
    return;
  }
  if (!admin.isActive) {
    res.status(403).json({ error: "Akun admin dinonaktifkan." });
    return;
  }
  if (!verifyPassword(password, admin.passwordHash)) {
    res.status(401).json({ error: "Username atau password salah." });
    return;
  }

  const token = signAdminToken(admin);
  res.json({
    token,
    admin: {
      id: admin.id,
      username: admin.username,
      name: admin.name,
      whatsapp: admin.whatsapp,
      isActive: admin.isActive,
    },
  });
});

// Get current admin info
router.get("/admin-auth/me", requireAdminAuth, async (req, res): Promise<void> => {
  const adminPayload = (req as any).admin;
  const [admin] = await db
    .select({
      id: adminsTable.id,
      username: adminsTable.username,
      name: adminsTable.name,
      whatsapp: adminsTable.whatsapp,
      isActive: adminsTable.isActive,
      createdAt: adminsTable.createdAt,
    })
    .from(adminsTable)
    .where(eq(adminsTable.id, adminPayload.id));

  if (!admin || !admin.isActive) {
    res.status(401).json({ error: "Admin tidak ditemukan atau sudah dinonaktifkan." });
    return;
  }
  res.json(admin);
});

// Owner login
router.post("/owner-auth/login", (req, res): void => {
  const { password } = req.body;
  if (!password || !checkOwnerPassword(password)) {
    res.status(401).json({ error: "Password owner salah." });
    return;
  }
  const token = signOwnerToken();
  res.json({ token });
});

export default router;
