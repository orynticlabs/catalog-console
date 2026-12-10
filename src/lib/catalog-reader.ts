import { Pool } from "pg";

/**
 * Read-only access to OryCMS/catalog's EXISTING shared Neon Postgres database —
 * connected as the restricted `console_reader` role (SELECT-only on a handful of
 * catalog_* tables). This is intentionally plain `pg`, not Prisma: Console does not
 * own this schema, must never migrate it, and must never write to it.
 *
 * See ~/.claude/plans/sparkling-skipping-wombat.md for the full architecture.
 */
const globalForPool = globalThis as unknown as {
  catalogReaderPool: Pool | undefined;
};

function createPool() {
  const connectionString = process.env.CATALOG_READONLY_DATABASE_URL;
  if (!connectionString) {
    throw new Error("CATALOG_READONLY_DATABASE_URL is not configured.");
  }
  return new Pool({ connectionString });
}

export const catalogReaderPool =
  globalForPool.catalogReaderPool ?? createPool();

if (process.env.NODE_ENV !== "production") {
  globalForPool.catalogReaderPool = catalogReaderPool;
}

/** Phase 0 verification helper — proves the read-only connection and grants work. */
export async function getCatalogProductPurchaseCount(
  productSlug: string
): Promise<number> {
  const result = await catalogReaderPool.query<{ count: string }>(
    `SELECT count(*)::text AS count FROM catalog_orders WHERE product_slug = $1`,
    [productSlug]
  );
  return Number(result.rows[0]?.count ?? 0);
}

export type CatalogUser = {
  id: string;
  email: string;
  name: string;
  company: string | null;
  passwordHash: string;
};

/**
 * Looked up by the catalog-purchase webhook to resolve the real customer (and their already-
 * bcrypt-hashed password — never a plaintext password anywhere in this flow) rather than
 * trusting the webhook payload's fields blindly. `userId` is catalog_users.id, a VarChar(64),
 * not a native UUID.
 */
export async function getCatalogUserById(userId: string): Promise<CatalogUser | null> {
  const result = await catalogReaderPool.query<{
    id: string;
    email: string;
    name: string;
    company: string | null;
    password_hash: string;
  }>(
    `SELECT id, email, name, company, password_hash FROM catalog_users WHERE id = $1`,
    [userId]
  );
  const row = result.rows[0];
  if (!row) return null;
  return { id: row.id, email: row.email, name: row.name, company: row.company, passwordHash: row.password_hash };
}
