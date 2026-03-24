/*
  Warnings:

  - Added the required column `categoryId` to the `routes` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "routes" ADD COLUMN     "categoryId" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "routes_categoryId_idx" ON "routes"("categoryId");

-- AddForeignKey
ALTER TABLE "routes" ADD CONSTRAINT "routes_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
