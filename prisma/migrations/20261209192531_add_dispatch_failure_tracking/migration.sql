-- AlterTable
ALTER TABLE "RescueRequest" ADD COLUMN     "dispatchFailedAt" TIMESTAMP(3),
ADD COLUMN     "dispatchFailureDetails" JSONB,
ADD COLUMN     "dispatchFailureReason" TEXT;
