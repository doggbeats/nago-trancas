-- CreateEnum
CREATE TYPE "GalleryGender" AS ENUM ('FEMININO', 'MASCULINO');

-- CreateTable
CREATE TABLE "GalleryModel" (
    "id" TEXT NOT NULL,
    "establishmentId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GalleryModel_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GalleryPhoto" (
    "id" TEXT NOT NULL,
    "establishmentId" TEXT NOT NULL,
    "modelId" TEXT NOT NULL,
    "imageUrl" TEXT,
    "imageData" BYTEA,
    "imageMimeType" TEXT,
    "alt" TEXT,
    "gender" "GalleryGender" NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GalleryPhoto_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "GalleryModel_establishmentId_sortOrder_idx" ON "GalleryModel"("establishmentId", "sortOrder");

-- CreateIndex
CREATE INDEX "GalleryPhoto_establishmentId_modelId_sortOrder_idx" ON "GalleryPhoto"("establishmentId", "modelId", "sortOrder");

-- AddForeignKey
ALTER TABLE "GalleryModel" ADD CONSTRAINT "GalleryModel_establishmentId_fkey" FOREIGN KEY ("establishmentId") REFERENCES "Establishment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GalleryPhoto" ADD CONSTRAINT "GalleryPhoto_establishmentId_fkey" FOREIGN KEY ("establishmentId") REFERENCES "Establishment"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GalleryPhoto" ADD CONSTRAINT "GalleryPhoto_modelId_fkey" FOREIGN KEY ("modelId") REFERENCES "GalleryModel"("id") ON DELETE CASCADE ON UPDATE CASCADE;
