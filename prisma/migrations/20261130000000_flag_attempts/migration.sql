-- CreateTable
CREATE TABLE "FlagAttempt" (
    "id" UUID NOT NULL,
    "flag" TEXT NOT NULL,
    "correct" BOOLEAN NOT NULL,
    "mode" TEXT NOT NULL,
    "hints" INTEGER NOT NULL DEFAULT 0,
    "answer" TEXT,
    "answeredAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "FlagAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FlagAttempt_flag_answeredAt_idx" ON "FlagAttempt"("flag", "answeredAt");
