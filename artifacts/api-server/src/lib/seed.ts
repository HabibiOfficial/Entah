import { db, packagesTable, paymentMethodsTable } from "@workspace/db";
import { count } from "drizzle-orm";
import { logger } from "./logger";

const DEFAULT_PACKAGES = [
  { name: "RAM 1GB",        description: "Server game dengan RAM 1GB",                    ramMb: 1024,  diskMb: 10240, cpuPercent: 100, pricePerMonth: 1000,  isUnlimited: false, eggId: 15, nodeId: 2 },
  { name: "RAM 2GB",        description: "Server game dengan RAM 2GB",                    ramMb: 2048,  diskMb: 10240, cpuPercent: 100, pricePerMonth: 2000,  isUnlimited: false, eggId: 15, nodeId: 2 },
  { name: "RAM 3GB",        description: "Server game dengan RAM 3GB",                    ramMb: 3072,  diskMb: 15360, cpuPercent: 100, pricePerMonth: 3000,  isUnlimited: false, eggId: 15, nodeId: 2 },
  { name: "RAM 4GB",        description: "Server game dengan RAM 4GB",                    ramMb: 4096,  diskMb: 20480, cpuPercent: 100, pricePerMonth: 4000,  isUnlimited: false, eggId: 15, nodeId: 2 },
  { name: "RAM 5GB",        description: "Server game dengan RAM 5GB",                    ramMb: 5120,  diskMb: 25600, cpuPercent: 100, pricePerMonth: 5000,  isUnlimited: false, eggId: 15, nodeId: 2 },
  { name: "RAM 6GB",        description: "Server game dengan RAM 6GB",                    ramMb: 6144,  diskMb: 30720, cpuPercent: 100, pricePerMonth: 6000,  isUnlimited: false, eggId: 15, nodeId: 2 },
  { name: "RAM 7GB",        description: "Server game dengan RAM 7GB",                    ramMb: 7168,  diskMb: 35840, cpuPercent: 100, pricePerMonth: 7000,  isUnlimited: false, eggId: 15, nodeId: 2 },
  { name: "RAM 8GB",        description: "Server game dengan RAM 8GB",                    ramMb: 8192,  diskMb: 40960, cpuPercent: 100, pricePerMonth: 8000,  isUnlimited: false, eggId: 15, nodeId: 2 },
  { name: "RAM 9GB",        description: "Server game dengan RAM 9GB",                    ramMb: 9216,  diskMb: 46080, cpuPercent: 100, pricePerMonth: 9000,  isUnlimited: false, eggId: 15, nodeId: 2 },
  { name: "RAM 10GB",       description: "Server game dengan RAM 10GB",                   ramMb: 10240, diskMb: 51200, cpuPercent: 100, pricePerMonth: 10000, isUnlimited: false, eggId: 15, nodeId: 2 },
  { name: "RAM UNLIMITED",  description: "Server game RAM tidak terbatas",                ramMb: 0,     diskMb: 51200, cpuPercent: 100, pricePerMonth: 12000, isUnlimited: true,  eggId: 15, nodeId: 2 },
  { name: "RESELLER PANEL", description: "Akses panel reseller untuk jualan server game", ramMb: 2048,  diskMb: 10240, cpuPercent: 100, pricePerMonth: 15000, isUnlimited: false, eggId: 15, nodeId: 2 },
  { name: "ADMIN PANEL",    description: "Akses panel admin untuk kelola reseller",       ramMb: 4096,  diskMb: 20480, cpuPercent: 100, pricePerMonth: 20000, isUnlimited: false, eggId: 15, nodeId: 2 },
  { name: "PARTNER PANEL",  description: "Akses panel partner dengan fitur premium",      ramMb: 8192,  diskMb: 40960, cpuPercent: 100, pricePerMonth: 25000, isUnlimited: false, eggId: 15, nodeId: 2 },
];

const DEFAULT_PAYMENT_METHODS = [
  {
    type: "qris",
    name: "QRIS",
    accountInfo: "HABIBIH HARAHAP – NMID: ID1025380344164",
    qrisImageUrl: "/qris.png",
    instructions: "Scan QR code menggunakan aplikasi e-wallet atau mobile banking manapun (GoPay, Dana, OVO, ShopeePay, dll). Lalu kirim bukti pembayaran ke WhatsApp.",
    isActive: true,
    sortOrder: 1,
  },
  {
    type: "dana",
    name: "Dana",
    accountInfo: "085169123955",
    qrisImageUrl: null,
    instructions: "Transfer ke nomor Dana: 085169123955 a.n. Habibih Harahap. Lalu kirim bukti pembayaran ke WhatsApp.",
    isActive: true,
    sortOrder: 2,
  },
  {
    type: "gopay",
    name: "GoPay",
    accountInfo: "085169123955",
    qrisImageUrl: null,
    instructions: "Transfer ke nomor GoPay: 085169123955 a.n. Habibih Harahap. Lalu kirim bukti pembayaran ke WhatsApp.",
    isActive: true,
    sortOrder: 3,
  },
];

export async function seedIfEmpty() {
  await seedPackages();
  await seedPaymentMethods();
}

async function seedPackages() {
  try {
    const [{ count: total }] = await db.select({ count: count() }).from(packagesTable);
    if (Number(total) > 0) {
      logger.info({ count: total }, "Packages already seeded, skipping.");
      return;
    }
    logger.info("Seeding default packages...");
    await db.insert(packagesTable).values(DEFAULT_PACKAGES.map((p) => ({ ...p, isActive: true })));
    logger.info({ count: DEFAULT_PACKAGES.length }, "Default packages seeded.");
  } catch (err) {
    logger.error({ err }, "Failed to seed packages — continuing.");
  }
}

async function seedPaymentMethods() {
  try {
    const [{ count: total }] = await db.select({ count: count() }).from(paymentMethodsTable);
    if (Number(total) > 0) {
      logger.info({ count: total }, "Payment methods already seeded, skipping.");
      return;
    }
    logger.info("Seeding default payment methods...");
    await db.insert(paymentMethodsTable).values(DEFAULT_PAYMENT_METHODS);
    logger.info({ count: DEFAULT_PAYMENT_METHODS.length }, "Default payment methods seeded.");
  } catch (err) {
    logger.error({ err }, "Failed to seed payment methods — continuing.");
  }
}
