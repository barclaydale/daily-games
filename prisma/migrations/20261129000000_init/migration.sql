-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "Result" (
    "id" SERIAL NOT NULL,
    "game" TEXT NOT NULL,
    "puzzleDate" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "maxScore" INTEGER,
    "won" BOOLEAN,
    "summary" TEXT NOT NULL,
    "raw" JSONB NOT NULL,
    "device" TEXT,
    "playedAt" TIMESTAMPTZ(3),
    "recordedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Result_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Result_puzzleDate_idx" ON "Result"("puzzleDate");

-- CreateIndex
CREATE UNIQUE INDEX "Result_game_puzzleDate_key" ON "Result"("game", "puzzleDate");

