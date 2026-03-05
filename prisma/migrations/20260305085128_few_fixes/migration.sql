/*
  Warnings:

  - You are about to drop the column `name` on the `signatory` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "certificate" ALTER COLUMN "national_id" DROP NOT NULL;

-- AlterTable
ALTER TABLE "signatory" DROP COLUMN "name";
