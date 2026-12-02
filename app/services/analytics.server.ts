import prisma from "../db.server";

export async function getReports(shop: string, days = 30) {
  const since = new Date();
  since.setDate(since.getDate() - days);

  const entitlements = await prisma.entitlement.findMany({
    where: { shop, createdAt: { gte: since }, status: "active" },
    include: { files: true },
  });

  const events = await prisma.deliveryEvent.findMany({
    where: {
      shop,
      createdAt: { gte: since },
      type: { in: ["download", "stream", "view"] },
    },
    orderBy: { createdAt: "asc" },
  });

  const downloads = entitlements.reduce(
    (sum, e) => sum + e.files.reduce((s, f) => s + f.downloadCount, 0),
    0,
  );
  const streams = entitlements.reduce(
    (sum, e) => sum + e.files.reduce((s, f) => s + f.streamCount, 0),
    0,
  );
  const views = entitlements.reduce(
    (sum, e) => sum + e.files.reduce((s, f) => s + f.viewCount, 0),
    0,
  );

  // Chart buckets by day
  const buckets: Record<string, { downloads: number; streams: number }> = {};
  for (let i = 0; i < days; i++) {
    const d = new Date(since);
    d.setDate(since.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    buckets[key] = { downloads: 0, streams: 0 };
  }

  for (const event of events) {
    const key = event.createdAt.toISOString().slice(0, 10);
    if (!buckets[key]) buckets[key] = { downloads: 0, streams: 0 };
    if (event.type === "download") buckets[key].downloads += 1;
    if (event.type === "stream") buckets[key].streams += 1;
  }

  const chart = Object.entries(buckets).map(([date, values]) => ({
    date,
    ...values,
  }));

  return {
    totalDigitalSales: entitlements.length, // proxy until money tracked
    orders: new Set(entitlements.map((e) => e.orderId)).size,
    downloads,
    streams,
    views,
    chart,
  };
}

export async function trackFileEvent(params: {
  shop: string;
  entitlementFileId: string;
  type: "download" | "view" | "stream";
  entitlementId?: string;
  orderId?: string | null;
}) {
  const field =
    params.type === "download"
      ? "downloadCount"
      : params.type === "stream"
        ? "streamCount"
        : "viewCount";

  await prisma.entitlementFile.update({
    where: { id: params.entitlementFileId },
    data: { [field]: { increment: 1 } },
  });

  await prisma.deliveryEvent.create({
    data: {
      shop: params.shop,
      entitlementId: params.entitlementId,
      orderId: params.orderId || undefined,
      type: params.type,
      metaJson: JSON.stringify({ entitlementFileId: params.entitlementFileId }),
    },
  });
}
