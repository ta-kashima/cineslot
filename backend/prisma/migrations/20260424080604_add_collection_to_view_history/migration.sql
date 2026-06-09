-- AlterTable
ALTER TABLE "ViewHistory" ADD COLUMN     "collectionId" INTEGER,
ADD COLUMN     "collectionName" TEXT;

-- CreateIndex
CREATE INDEX "ViewHistory_userId_collectionId_idx" ON "ViewHistory"("userId", "collectionId");
