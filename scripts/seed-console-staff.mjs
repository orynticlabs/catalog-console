// Bootstraps the real Console operator as super_admin BEFORE any RBAC enforcement is wired in
// (Phase 6, Step 1) — must run and be verified first, so the only real user is never locked out.
//
// Run with: node --env-file=.env.local scripts/seed-console-staff.mjs

import { PrismaClient } from "../generated/prisma-console/index.js";

const prisma = new PrismaClient({
  datasources: { db: { url: process.env.CONSOLE_DATABASE_URL } },
});

async function main() {
  const staff = await prisma.consoleStaffRole.upsert({
    where: { email: "tushar.gupta@orynticlabs.com" },
    update: { role: "super_admin", productId: null },
    create: { email: "tushar.gupta@orynticlabs.com", role: "super_admin", productId: null },
  });
  console.log(`Staff role ready: ${staff.email} -> ${staff.role}`);
}

await main();
await prisma.$disconnect();
