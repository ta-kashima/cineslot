/*
  Warnings:

  - A unique constraint covering the columns `[userId,movieId]` on the table `ViewHistory` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `status` to the `ViewHistory` table without a default value. This is not possible if the table is not empty.
  - Added the required column `title` to the `ViewHistory` table without a default value. This is not possible if the table is not empty.
  - Added the required column `updatedAt` to the `ViewHistory` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "ViewHistory" ADD COLUMN     "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
ADD COLUMN     "posterPath" TEXT,
ADD COLUMN     "runtime" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "status" TEXT NOT NULL,
ADD COLUMN     "title" TEXT NOT NULL,
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "voteAverage" DOUBLE PRECISION NOT NULL DEFAULT 0,
ALTER COLUMN "watchedAt" DROP NOT NULL,
ALTER COLUMN "watchedAt" DROP DEFAULT;

-- CreateIndex
CREATE INDEX "ViewHistory_userId_status_idx" ON "ViewHistory"("userId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "ViewHistory_userId_movieId_key" ON "ViewHistory"("userId", "movieId");
