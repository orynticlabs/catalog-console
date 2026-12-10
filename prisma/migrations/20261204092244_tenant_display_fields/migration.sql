/*
  Warnings:

  - You are about to drop the column `business_schema_name` on the `tenants` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "tenants" DROP COLUMN "business_schema_name",
ADD COLUMN     "business_database_name" TEXT,
ADD COLUMN     "business_name" TEXT,
ADD COLUMN     "last_provisioning_error" TEXT,
ADD COLUMN     "owner_email" TEXT;
