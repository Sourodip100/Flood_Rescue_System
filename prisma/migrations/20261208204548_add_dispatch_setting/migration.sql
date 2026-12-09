-- CreateTable
CREATE TABLE "DispatchSetting" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "autoAssignEnabled" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DispatchSetting_pkey" PRIMARY KEY ("id")
);
