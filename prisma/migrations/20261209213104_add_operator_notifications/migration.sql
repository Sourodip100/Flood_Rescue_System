-- AlterTable
ALTER TABLE "Notification" ADD COLUMN     "operatorId" INTEGER,
ALTER COLUMN "rescuerId" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "Notification_operatorId_isRead_idx" ON "Notification"("operatorId", "isRead");

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_operatorId_fkey" FOREIGN KEY ("operatorId") REFERENCES "Operator"("id") ON DELETE CASCADE ON UPDATE CASCADE;
