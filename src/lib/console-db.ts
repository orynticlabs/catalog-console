import { PrismaClient } from "../../generated/prisma-console/index.js";

/**
 * Console's own database (Product/Plan/Feature/Tenant/...) — local Postgres,
 * DBeaver-managed, connected as the restricted `console_app` role at runtime.
 * Never Neon — see prisma/schema.prisma's header comment.
 */
const globalForPrisma = globalThis as unknown as {
  consoleDb: PrismaClient | undefined;
};

function createClient() {
  const url = process.env.CONSOLE_RUNTIME_DATABASE_URL;
  if (!url) {
    throw new Error("CONSOLE_RUNTIME_DATABASE_URL is not configured.");
  }
  return new PrismaClient({ datasources: { db: { url } } });
}

export const consoleDb = globalForPrisma.consoleDb ?? createClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.consoleDb = consoleDb;
}
