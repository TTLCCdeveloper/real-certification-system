-- CreateEnum
CREATE TYPE "CertificateType" AS ENUM ('TRAINING_CERTIFICATE', 'CERTIFICATE_OF_ATTENDANCE');

-- AlterTable
ALTER TABLE "course" ADD COLUMN     "cert_type" "CertificateType" NOT NULL DEFAULT 'TRAINING_CERTIFICATE',
ADD COLUMN     "show_score" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "module" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "courseId" TEXT NOT NULL,

    CONSTRAINT "module_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "module" ADD CONSTRAINT "module_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "course"("id") ON DELETE CASCADE ON UPDATE CASCADE;
