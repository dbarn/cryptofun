-- CreateTable
CREATE TABLE "Asset" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "symbol" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "metadata" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "OHLCVSnapshot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "assetId" TEXT NOT NULL,
    "timestamp" DATETIME NOT NULL,
    "open" DECIMAL(28, 10) NOT NULL,
    "high" DECIMAL(28, 10) NOT NULL,
    "low" DECIMAL(28, 10) NOT NULL,
    "close" DECIMAL(28, 10) NOT NULL,
    "volume" DECIMAL(28, 10) NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "OHLCVSnapshot_assetId_fkey" FOREIGN KEY ("assetId") REFERENCES "Asset" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ProviderSyncState" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "assetId" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "lastSyncedAt" DATETIME,
    "metadata" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ProviderSyncState_assetId_fkey" FOREIGN KEY ("assetId") REFERENCES "Asset" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "Asset_providerId_key" ON "Asset" ("providerId");

-- CreateIndex
CREATE UNIQUE INDEX "ProviderSyncState_assetId_provider_key" ON "ProviderSyncState" ("assetId", "provider");

-- CreateIndex
CREATE UNIQUE INDEX "OHLCVSnapshot_assetId_timestamp_key" ON "OHLCVSnapshot" ("assetId", "timestamp");

-- CreateIndex
CREATE INDEX "OHLCVSnapshot_timestamp_idx" ON "OHLCVSnapshot" ("timestamp");

-- CreateIndex
CREATE INDEX "OHLCVSnapshot_assetId_timestamp_idx" ON "OHLCVSnapshot" ("assetId", "timestamp");
