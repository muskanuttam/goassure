import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
  __goassurePrisma?: PrismaClient;
};

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return false;
  if (url.includes('USER:PASSWORD@HOST')) return false;
  return true;
}

export function getPrisma(): PrismaClient | null {
  if (!isDatabaseConfigured()) return null;
  if (!globalForPrisma.__goassurePrisma) {
    globalForPrisma.__goassurePrisma = new PrismaClient();
  }
  return globalForPrisma.__goassurePrisma;
}
