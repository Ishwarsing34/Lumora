-- Vector search, for finding past incidents by meaning
CREATE EXTENSION IF NOT EXISTS vector;

-- AlterTable
ALTER TABLE "Incident" ADD COLUMN     "fix" VARCHAR(2000);

-- CreateTable
CREATE TABLE "Runbook" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "projectId" TEXT,
    "title" VARCHAR(120) NOT NULL,
    "body" VARCHAR(10000) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Runbook_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MemoryChunk" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "runbookId" TEXT,
    "incidentId" TEXT,
    "content" TEXT NOT NULL,
    "embedding" vector(384),

    CONSTRAINT "MemoryChunk_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Runbook_ownerId_idx" ON "Runbook"("ownerId");

-- CreateIndex
CREATE INDEX "MemoryChunk_ownerId_idx" ON "MemoryChunk"("ownerId");

-- CreateIndex
CREATE INDEX "MemoryChunk_runbookId_idx" ON "MemoryChunk"("runbookId");

-- CreateIndex
CREATE INDEX "MemoryChunk_incidentId_idx" ON "MemoryChunk"("incidentId");

-- AddForeignKey
ALTER TABLE "Runbook" ADD CONSTRAINT "Runbook_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Runbook" ADD CONSTRAINT "Runbook_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MemoryChunk" ADD CONSTRAINT "MemoryChunk_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MemoryChunk" ADD CONSTRAINT "MemoryChunk_runbookId_fkey" FOREIGN KEY ("runbookId") REFERENCES "Runbook"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MemoryChunk" ADD CONSTRAINT "MemoryChunk_incidentId_fkey" FOREIGN KEY ("incidentId") REFERENCES "Incident"("id") ON DELETE CASCADE ON UPDATE CASCADE;

