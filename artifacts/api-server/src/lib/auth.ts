import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import type { Request, Response, NextFunction } from "express";
import type { ResellerPublic } from "@workspace/db";

const JWT_SECRET = process.env.JWT_SECRET || "habibi-reseller-secret-key-2026";
const JWT_EXPIRES = "7d";

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 10);
}

export function verifyPassword(password: string, hash: string): boolean {
  return bcrypt.compareSync(password, hash);
}

export function signToken(reseller: ResellerPublic): string {
  return jwt.sign(
    { id: reseller.id, username: reseller.username, name: reseller.name },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES }
  );
}

export function verifyToken(token: string): ResellerPublic | null {
  try {
    const payload = jwt.verify(token, JWT_SECRET) as any;
    return { id: payload.id, username: payload.username, name: payload.name, whatsapp: null, isActive: true, createdAt: new Date() };
  } catch {
    return null;
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Login diperlukan untuk melakukan pemesanan." });
    return;
  }
  const token = authHeader.slice(7);
  const reseller = verifyToken(token);
  if (!reseller) {
    res.status(401).json({ error: "Token tidak valid atau sudah expired. Silakan login ulang." });
    return;
  }
  (req as any).reseller = reseller;
  next();
}
