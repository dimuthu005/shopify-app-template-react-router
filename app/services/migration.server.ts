import { nanoid } from "nanoid";
import prisma from "../db.server";
import { importKeys } from "./licenses.server";

export async function createMigrationJob(
  shop: string,
  importType: string,
  source = "csv",
) {
  return prisma.migrationJob.create({
    data: {
      shop,
      importType,
      source,
      status: "pending",
    },
  });
}

export async function runLicenseKeyImport(
  shop: string,
  productId: string,
  csvText: string,
) {
  const job = await createMigrationJob(shop, "license_keys", "csv");
  await prisma.migrationJob.update({
    where: { id: job.id },
    data: { status: "running" },
  });

  try {
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .flatMap((line) => line.split(",").map((p) => p.trim()))
      .filter(Boolean);

    const result = await importKeys(shop, productId, lines);
    await prisma.migrationJob.update({
      where: { id: job.id },
      data: {
        status: "completed",
        totalRows: lines.length,
        successRows: result.created,
        errorRows: Math.max(0, lines.length - result.created),
      },
    });
    return { jobId: job.id, ...result };
  } catch (error) {
    await prisma.migrationJob.update({
      where: { id: job.id },
      data: {
        status: "failed",
        errorLog: error instanceof Error ? error.message : String(error),
      },
    });
    throw error;
  }
}

function normalizeTitle(value: string) {
  return value.trim().toLowerCase();
}

/**
 * CSV columns: orderId,orderName,customerEmail,productTitle,licenseKey
 * Creates entitlements for historical orders (files already attached to product).
 */
export async function runPastOrderImport(
  shop: string,
  csvText: string,
  productsByTitle: Map<string, string>,
) {
  const job = await createMigrationJob(shop, "past_orders", "csv");
  await prisma.migrationJob.update({
    where: { id: job.id },
    data: { status: "running" },
  });

  const rows = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .filter((l) => !l.toLowerCase().startsWith("orderid"));

  let success = 0;
  const errors: string[] = [];

  try {
    for (const row of rows) {
      const [orderIdRaw, orderName, customerEmail, productTitleRaw, licenseKey] =
        row.split(",").map((p) => p.trim());
      if (!orderIdRaw || !productTitleRaw) {
        errors.push(`Invalid row: ${row}`);
        continue;
      }

      const orderId = orderIdRaw.startsWith("gid://")
        ? orderIdRaw
        : `gid://shopify/Order/${orderIdRaw}`;

      let productId = productsByTitle.get(normalizeTitle(productTitleRaw));
      if (!productId) {
        // Fall back to products that already have DigiVault files by title.
        const fileMatch = await prisma.productFile.findFirst({
          where: {
            shop,
            productTitle: { equals: productTitleRaw },
          },
        });
        productId = fileMatch?.productId;
      }

      if (!productId) {
        errors.push(`Unknown product title: ${productTitleRaw}`);
        continue;
      }

      const files = await prisma.productFile.findMany({
        where: { shop, productId },
      });
      if (!files.length) {
        errors.push(`No DigiVault files for product ${productTitleRaw}`);
        continue;
      }

      const existing = await prisma.entitlement.findFirst({
        where: { shop, orderId, productId },
      });
      if (existing) {
        success += 1;
        continue;
      }

      await prisma.entitlement.create({
        data: {
          shop,
          orderId,
          orderName: orderName || undefined,
          customerEmail: customerEmail || undefined,
          productId,
          accessToken: nanoid(32),
          licenseKeyValue: licenseKey || undefined,
          status: "active",
          files: {
            create: files.map((f) => ({ productFileId: f.id })),
          },
        },
      });
      success += 1;
    }

    await prisma.migrationJob.update({
      where: { id: job.id },
      data: {
        status: errors.length && !success ? "failed" : "completed",
        totalRows: rows.length,
        successRows: success,
        errorRows: errors.length,
        errorLog: errors.slice(0, 20).join("\n"),
      },
    });

    return { jobId: job.id, success, errors };
  } catch (error) {
    await prisma.migrationJob.update({
      where: { id: job.id },
      data: {
        status: "failed",
        errorLog: error instanceof Error ? error.message : String(error),
      },
    });
    throw error;
  }
}

export async function listMigrationJobs(shop: string) {
  return prisma.migrationJob.findMany({
    where: { shop },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
}
