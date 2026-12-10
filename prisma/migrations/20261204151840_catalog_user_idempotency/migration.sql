-- AlterTable
ALTER TABLE "tenants" ALTER COLUMN "catalog_user_id" SET DATA TYPE TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "tenants_product_id_catalog_user_id_key" ON "tenants"("product_id", "catalog_user_id");

