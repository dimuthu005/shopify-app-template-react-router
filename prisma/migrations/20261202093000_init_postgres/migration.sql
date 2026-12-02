-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "isOnline" BOOLEAN NOT NULL DEFAULT false,
    "scope" TEXT,
    "expires" TIMESTAMP(3),
    "accessToken" TEXT NOT NULL,
    "userId" BIGINT,
    "firstName" TEXT,
    "lastName" TEXT,
    "email" TEXT,
    "accountOwner" BOOLEAN NOT NULL DEFAULT false,
    "locale" TEXT,
    "collaborator" BOOLEAN DEFAULT false,
    "emailVerified" BOOLEAN DEFAULT false,
    "refreshToken" TEXT,
    "refreshTokenExpires" TIMESTAMP(3),

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ShopSettings" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "plan" TEXT NOT NULL DEFAULT 'free',
    "autoFulfillDigital" BOOLEAN NOT NULL DEFAULT true,
    "fulfillPhysicalWhenMixed" BOOLEAN NOT NULL DEFAULT false,
    "allowBuyerUploads" BOOLEAN NOT NULL DEFAULT false,
    "sendEmailAfterPayment" BOOLEAN NOT NULL DEFAULT true,
    "senderName" TEXT NOT NULL DEFAULT 'DigiVault Store',
    "senderEmail" TEXT,
    "replyToEmail" TEXT,
    "receiverEmail" TEXT,
    "portalButtonLabel" TEXT NOT NULL DEFAULT 'Access Content',
    "showDigitalOnThankYou" BOOLEAN NOT NULL DEFAULT true,
    "showDigitalOnOrderStatus" BOOLEAN NOT NULL DEFAULT true,
    "showEmailDeliveryStatus" BOOLEAN NOT NULL DEFAULT true,
    "onboardingJson" TEXT NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ShopSettings_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ProductFile" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "variantId" TEXT,
    "productTitle" TEXT,
    "fileName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "r2Key" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "stampPdf" BOOLEAN NOT NULL DEFAULT false,
    "stampTilt" INTEGER NOT NULL DEFAULT 10,
    "pdfPassword" TEXT,
    "hideDownload" BOOLEAN NOT NULL DEFAULT false,
    "streamOnly" BOOLEAN NOT NULL DEFAULT false,
    "allowOnlineRead" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductFile_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "LicensePool" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "name" TEXT NOT NULL DEFAULT 'Default',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LicensePool_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "LicenseKey" (
    "id" TEXT NOT NULL,
    "poolId" TEXT NOT NULL,
    "keyValue" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'available',
    "assignedOrderId" TEXT,
    "assignedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LicenseKey_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Entitlement" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "orderName" TEXT,
    "orderNumber" TEXT,
    "lineItemId" TEXT,
    "productId" TEXT,
    "variantId" TEXT,
    "customerEmail" TEXT,
    "customerId" TEXT,
    "accessToken" TEXT NOT NULL,
    "licenseKeyValue" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "emailSentAt" TIMESTAMP(3),
    "fulfilledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Entitlement_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "EntitlementFile" (
    "id" TEXT NOT NULL,
    "entitlementId" TEXT NOT NULL,
    "productFileId" TEXT NOT NULL,
    "downloadCount" INTEGER NOT NULL DEFAULT 0,
    "viewCount" INTEGER NOT NULL DEFAULT 0,
    "streamCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EntitlementFile_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "DeliveryEvent" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "entitlementId" TEXT,
    "orderId" TEXT,
    "type" TEXT NOT NULL,
    "metaJson" TEXT NOT NULL DEFAULT '{}',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DeliveryEvent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "MigrationJob" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "source" TEXT NOT NULL DEFAULT 'csv',
    "importType" TEXT NOT NULL,
    "totalRows" INTEGER NOT NULL DEFAULT 0,
    "successRows" INTEGER NOT NULL DEFAULT 0,
    "errorRows" INTEGER NOT NULL DEFAULT 0,
    "errorLog" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MigrationJob_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "BillingSubscription" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "planCode" TEXT NOT NULL DEFAULT 'free',
    "shopifyChargeId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "trialEndsAt" TIMESTAMP(3),
    "currentPeriodEnd" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BillingSubscription_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "BuyerUpload" (
    "id" TEXT NOT NULL,
    "shop" TEXT NOT NULL,
    "entitlementId" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "r2Key" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BuyerUpload_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ShopSettings_shop_key" ON "ShopSettings"("shop");
CREATE INDEX "ProductFile_shop_productId_idx" ON "ProductFile"("shop", "productId");
CREATE INDEX "LicensePool_shop_productId_idx" ON "LicensePool"("shop", "productId");
CREATE INDEX "LicenseKey_poolId_status_idx" ON "LicenseKey"("poolId", "status");
CREATE UNIQUE INDEX "Entitlement_accessToken_key" ON "Entitlement"("accessToken");
CREATE INDEX "Entitlement_shop_orderId_idx" ON "Entitlement"("shop", "orderId");
CREATE INDEX "Entitlement_accessToken_idx" ON "Entitlement"("accessToken");
CREATE UNIQUE INDEX "EntitlementFile_entitlementId_productFileId_key" ON "EntitlementFile"("entitlementId", "productFileId");
CREATE INDEX "DeliveryEvent_shop_type_createdAt_idx" ON "DeliveryEvent"("shop", "type", "createdAt");
CREATE UNIQUE INDEX "BillingSubscription_shop_key" ON "BillingSubscription"("shop");
CREATE INDEX "BuyerUpload_shop_entitlementId_idx" ON "BuyerUpload"("shop", "entitlementId");

ALTER TABLE "ProductFile" ADD CONSTRAINT "ProductFile_shop_fkey" FOREIGN KEY ("shop") REFERENCES "ShopSettings"("shop") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LicensePool" ADD CONSTRAINT "LicensePool_shop_fkey" FOREIGN KEY ("shop") REFERENCES "ShopSettings"("shop") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LicenseKey" ADD CONSTRAINT "LicenseKey_poolId_fkey" FOREIGN KEY ("poolId") REFERENCES "LicensePool"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Entitlement" ADD CONSTRAINT "Entitlement_shop_fkey" FOREIGN KEY ("shop") REFERENCES "ShopSettings"("shop") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "EntitlementFile" ADD CONSTRAINT "EntitlementFile_entitlementId_fkey" FOREIGN KEY ("entitlementId") REFERENCES "Entitlement"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "EntitlementFile" ADD CONSTRAINT "EntitlementFile_productFileId_fkey" FOREIGN KEY ("productFileId") REFERENCES "ProductFile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DeliveryEvent" ADD CONSTRAINT "DeliveryEvent_shop_fkey" FOREIGN KEY ("shop") REFERENCES "ShopSettings"("shop") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DeliveryEvent" ADD CONSTRAINT "DeliveryEvent_entitlementId_fkey" FOREIGN KEY ("entitlementId") REFERENCES "Entitlement"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "MigrationJob" ADD CONSTRAINT "MigrationJob_shop_fkey" FOREIGN KEY ("shop") REFERENCES "ShopSettings"("shop") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "BillingSubscription" ADD CONSTRAINT "BillingSubscription_shop_fkey" FOREIGN KEY ("shop") REFERENCES "ShopSettings"("shop") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "BuyerUpload" ADD CONSTRAINT "BuyerUpload_entitlementId_fkey" FOREIGN KEY ("entitlementId") REFERENCES "Entitlement"("id") ON DELETE CASCADE ON UPDATE CASCADE;
