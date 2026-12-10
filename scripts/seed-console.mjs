// Seeds Console's own database with the first real product (RMS) — names and slugs taken
// directly from catalog/src/data/products/restaurant-cafe-management-os.ts (the live product
// definition catalog's checkout actually reads from) so they match real purchase data later.
//
// PlanFeature assignment below is a first-pass, deliberately provisional mapping — not a
// confirmed business decision — see the comment at that section.
//
// Run with: node --env-file=.env.local scripts/seed-console.mjs

import { PrismaClient } from "../generated/prisma-console/index.js";

const prisma = new PrismaClient({
  datasources: { db: { url: process.env.CONSOLE_DATABASE_URL } },
});

const PERMISSION_FEATURES = [
  { key: "tables:manage", label: "Manage floor plan & tables" },
  { key: "tables:transfer", label: "Transfer table sessions" },
  { key: "tables:merge", label: "Merge table sessions" },
  { key: "tables:delete", label: "Delete tables" },
  { key: "catalog:manage", label: "Manage product catalog" },
  { key: "orders:void", label: "Void order items" },
  { key: "kitchen:manage", label: "Manage kitchen stations & KDS" },
  { key: "billing:manage", label: "Manage tax & service-charge rules" },
  { key: "payments:refund", label: "Refund payments" },
  { key: "outlets:manage", label: "Manage outlets (multi-location)" },
];

// Provisional — not yet a confirmed product/business decision. Basic gets core
// day-to-day operation features; Pro adds kitchen/billing management; Growth adds
// multi-outlet; Custom gets everything. Revisit before this gates real customers.
const PLAN_FEATURE_KEYS = {
  basic: ["tables:manage", "tables:transfer", "catalog:manage", "orders:void"],
  pro: [
    "tables:manage",
    "tables:transfer",
    "tables:merge",
    "catalog:manage",
    "orders:void",
    "kitchen:manage",
    "billing:manage",
  ],
  growth: [
    "tables:manage",
    "tables:transfer",
    "tables:merge",
    "tables:delete",
    "catalog:manage",
    "orders:void",
    "kitchen:manage",
    "billing:manage",
    "payments:refund",
    "outlets:manage",
  ],
  custom: PERMISSION_FEATURES.map((f) => f.key),
};

async function main() {
  const product = await prisma.product.upsert({
    where: { slug: "restaurant-cafe-management-os" },
    update: { serviceTokenRef: "RMS_SERVICE_TOKEN" },
    create: {
      slug: "restaurant-cafe-management-os",
      name: "OrynticLabs Restaurant & Café Management OS",
      provisioningBaseUrl: "http://localhost:3010",
      serviceTokenRef: "RMS_SERVICE_TOKEN",
    },
  });

  const features = {};
  for (const f of PERMISSION_FEATURES) {
    features[f.key] = await prisma.feature.upsert({
      where: { productId_key: { productId: product.id, key: f.key } },
      update: { label: f.label },
      create: { productId: product.id, key: f.key, label: f.label },
    });
  }

  const planDefs = [
    { slug: "basic", name: "Basic", billingCycle: "monthly", displayPriceRef: "₹799/outlet/month" },
    { slug: "pro", name: "Pro", billingCycle: "monthly", displayPriceRef: "₹1,499/outlet/month" },
    { slug: "growth", name: "Growth", billingCycle: "monthly", displayPriceRef: "₹2,999/month (up to 3 outlets)" },
    { slug: "custom", name: "Custom", billingCycle: null, displayPriceRef: "Quoted" },
  ];

  for (const def of planDefs) {
    const plan = await prisma.plan.upsert({
      where: { productId_slug: { productId: product.id, slug: def.slug } },
      update: { name: def.name, billingCycle: def.billingCycle, displayPriceRef: def.displayPriceRef },
      create: { productId: product.id, ...def },
    });

    const keys = PLAN_FEATURE_KEYS[def.slug] ?? [];
    for (const key of keys) {
      await prisma.planFeature.upsert({
        where: { planId_featureId: { planId: plan.id, featureId: features[key].id } },
        update: {},
        create: { planId: plan.id, featureId: features[key].id },
      });
    }
    console.log(`Plan ready: ${def.name} (${keys.length} features)`);
  }

  const existingDeployment = await prisma.deployment.findFirst({ where: { productId: product.id } });
  if (!existingDeployment) {
    await prisma.deployment.create({
      data: { productId: product.id, label: "RMS primary (local dev)", baseApiUrl: "http://localhost:3010" },
    });
  }

  console.log(`Product ready: ${product.name} (${product.id})`);
}

await main();
await prisma.$disconnect();
