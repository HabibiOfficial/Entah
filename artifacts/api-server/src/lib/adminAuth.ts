import jwt from "jsonwebtoken";
import type { Request, Response, NextFunction } from "express";

const ADMIN_JWT_SECRET = process.env.ADMIN_JWT_SECRET || "habibi-admin-secret-key-2026";
const OWNER_PASSWORD   = process.env.OWNER_PASSWORD   || "ownerhabibi123";
const JWT_EXPIRES = "7d";

// ── Admin JWT ─────────────────────────────────────────────────

export function signAdminToken(admin: { id: number; username: string; name: string }): string {
  return jwt.sign(
    { id: admin.id, username: admin.username, name: admin.name, role: "admin" },
    ADMIN_JWT_SECRET,
    { expiresIn: JWT_EXPIRES }
  );
}

export function verifyAdminToken(token: string): { id: number; username: string; name: string } | null {
  try {
    const p = jwt.verify(token, ADMIN_JWT_SECRET) as any;
    if (p.role !== "admin") return null;
    return { id: p.id, username: p.username, name: p.name };
  } catch {
    return null;
  }
}

export function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Login admin diperlukan." });
    return;
  }
  const admin = verifyAdminToken(header.slice(7));
  if (!admin) {
    res.status(401).json({ error: "Token admin tidak valid atau sudah expired." });
    return;
  }
  (req as any).admin = admin;
  next();
}

// ── Owner auth (simple password → JWT) ───────────────────────

const OWNER_JWT_SECRET = process.env.OWNER_JWT_SECRET || "habibi-owner-secret-key-2026";

export function checkOwnerPassword(password: string): boolean {
  return password === OWNER_PASSWORD;
}

export function signOwnerToken(): string {
  return jwt.sign({ role: "owner" }, OWNER_JWT_SECRET, { expiresIn: "1d" });
}

export function verifyOwnerToken(token: string): boolean {
  try {
    const p = jwt.verify(token, OWNER_JWT_SECRET) as any;
    return p.role === "owner";
  } catch {
    return false;
  }
}

export function requireOwnerAuth(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Akses owner diperlukan." });
    return;
  }
  if (!verifyOwnerToken(header.slice(7))) {
    res.status(401).json({ error: "Token owner tidak valid." });
    return;
  }
  next();
}
