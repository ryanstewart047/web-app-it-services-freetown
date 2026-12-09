CREATE TABLE "simguard_email_challenges" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "ipHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "consumedAt" TIMESTAMP(3),

    CONSTRAINT "simguard_email_challenges_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "simguard_email_challenges_email_createdAt_idx"
    ON "simguard_email_challenges"("email", "createdAt");
CREATE INDEX "simguard_email_challenges_ipHash_createdAt_idx"
    ON "simguard_email_challenges"("ipHash", "createdAt");

CREATE TABLE "simguard_devices" (
    "id" TEXT NOT NULL,
    "tokenId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastAlertAt" TIMESTAMP(3),
    "lastTestAt" TIMESTAMP(3),

    CONSTRAINT "simguard_devices_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "simguard_devices_tokenId_key" ON "simguard_devices"("tokenId");
CREATE INDEX "simguard_devices_email_idx" ON "simguard_devices"("email");
