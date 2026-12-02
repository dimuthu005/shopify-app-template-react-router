import prisma from "../db.server";
import { deleteWithFallback } from "./r2.server";

function customerWhere(
  shop: string,
  customer?: { id?: number; email?: string },
) {
  return {
    shop,
    OR: [
      customer?.email ? { customerEmail: customer.email } : undefined,
      customer?.id ? { customerId: String(customer.id) } : undefined,
    ].filter(Boolean) as Array<
      { customerEmail: string } | { customerId: string }
    >,
  };
}

export async function collectCustomerDataRequest(params: {
  shop: string;
  customer?: { id?: number; email?: string };
  ordersRequested?: number[];
}) {
  const entitlements = await prisma.entitlement.findMany({
    where: customerWhere(params.shop, params.customer),
    include: {
      files: { include: { productFile: true } },
      buyerUploads: true,
    },
  });

  const summary = {
    customerId: params.customer?.id ?? null,
    customerEmail: params.customer?.email ?? null,
    ordersRequested: params.ordersRequested || [],
    entitlementCount: entitlements.length,
    entitlements: entitlements.map((e) => ({
      orderId: e.orderId,
      orderName: e.orderName,
      status: e.status,
      fileCount: e.files.length,
      buyerUploadCount: e.buyerUploads.length,
      createdAt: e.createdAt,
    })),
  };

  await prisma.deliveryEvent.create({
    data: {
      shop: params.shop,
      type: "gdpr_data_request",
      metaJson: JSON.stringify({
        customerId: summary.customerId,
        entitlementCount: summary.entitlementCount,
        ordersRequested: summary.ordersRequested,
        // Store summary for merchant follow-up; no download URLs or access tokens
        entitlements: summary.entitlements,
      }),
    },
  });

  return summary;
}

export async function redactCustomerData(params: {
  shop: string;
  customer?: { id?: number; email?: string };
}) {
  const entitlements = await prisma.entitlement.findMany({
    where: customerWhere(params.shop, params.customer),
    include: { buyerUploads: true },
  });

  for (const entitlement of entitlements) {
    for (const upload of entitlement.buyerUploads) {
      await deleteWithFallback(upload.r2Key).catch(() => undefined);
    }
    if (entitlement.buyerUploads.length) {
      await prisma.buyerUpload.deleteMany({
        where: { entitlementId: entitlement.id },
      });
    }
  }

  await prisma.entitlement.updateMany({
    where: customerWhere(params.shop, params.customer),
    data: {
      customerEmail: null,
      customerId: null,
      status: "revoked",
    },
  });
}

export async function redactShopData(shop: string) {
  const [productFiles, buyerUploads] = await Promise.all([
    prisma.productFile.findMany({ where: { shop }, select: { r2Key: true } }),
    prisma.buyerUpload.findMany({ where: { shop }, select: { r2Key: true } }),
  ]);

  for (const file of productFiles) {
    await deleteWithFallback(file.r2Key).catch(() => undefined);
  }
  for (const upload of buyerUploads) {
    await deleteWithFallback(upload.r2Key).catch(() => undefined);
  }

  await prisma.deliveryEvent.deleteMany({ where: { shop } });
  await prisma.buyerUpload.deleteMany({ where: { shop } });
  await prisma.entitlementFile.deleteMany({
    where: { entitlement: { shop } },
  });
  await prisma.entitlement.deleteMany({ where: { shop } });
  await prisma.licenseKey.deleteMany({
    where: { pool: { shop } },
  });
  await prisma.licensePool.deleteMany({ where: { shop } });
  await prisma.productFile.deleteMany({ where: { shop } });
  await prisma.migrationJob.deleteMany({ where: { shop } });
  await prisma.billingSubscription.deleteMany({ where: { shop } });
  await prisma.shopSettings.deleteMany({ where: { shop } });
  await prisma.session.deleteMany({ where: { shop } });
}
