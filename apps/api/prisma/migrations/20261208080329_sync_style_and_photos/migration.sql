-- AlterTable
ALTER TABLE "Message" ADD COLUMN     "imageDataUrl" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "accessoryId" TEXT,
ADD COLUMN     "placedProps" JSONB,
ADD COLUMN     "spiritColor" TEXT;
