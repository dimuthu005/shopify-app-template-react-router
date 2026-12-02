import prisma from "../db.server";

export async function listPools(shop: string, productId: string) {
  return prisma.licensePool.findMany({
    where: { shop, productId },
    include: {
      keys: {
        orderBy: { createdAt: "desc" },
      },
    },
    orderBy: { createdAt: "asc" },
  });
}

export async function ensureDefaultPool(shop: string, productId: string) {
  const existing = await prisma.licensePool.findFirst({
    where: { shop, productId },
  });
  if (existing) return existing;
  return prisma.licensePool.create({
    data: { shop, productId, name: "Default" },
  });
}

export async function importKeys(shop: string, productId: string, keys: string[]) {
  const pool = await ensureDefaultPool(shop, productId);
  const cleaned = keys.map((k) => k.trim()).filter(Boolean);
  if (!cleaned.length) return { created: 0 };

  await prisma.licenseKey.createMany({
    data: cleaned.map((keyValue) => ({
      poolId: pool.id,
      keyValue,
      status: "available",
    })),
  });

  return { created: cleaned.length, poolId: pool.id };
}

export async function assignLicenseKey(shop: string, productId: string, orderId: string) {
  const pool = await prisma.licensePool.findFirst({
    where: { shop, productId },
    include: {
      keys: {
        where: { status: "available" },
        take: 1,
        orderBy: { createdAt: "asc" },
      },
    },
  });

  const key = pool?.keys[0];
  if (!key) return null;

  await prisma.licenseKey.update({
    where: { id: key.id },
    data: {
      status: "assigned",
      assignedOrderId: orderId,
      assignedAt: new Date(),
    },
  });

  return key.keyValue;
}
