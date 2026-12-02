import prisma from "../db.server";
import { trackFileEvent } from "./analytics.server";
import {
  getBytesWithFallback,
  signedUrlWithFallback,
} from "./r2.server";
import { stampPdf } from "./pdf.server";

export async function getPortalByToken(accessToken: string) {
  return prisma.entitlement.findUnique({
    where: { accessToken },
    include: {
      files: {
        include: { productFile: true },
      },
      shopSettings: true,
    },
  });
}

export async function resolveDownload(params: {
  accessToken: string;
  entitlementFileId: string;
  mode: "download" | "view" | "stream";
}) {
  const entitlement = await getPortalByToken(params.accessToken);
  if (!entitlement || entitlement.status !== "active") {
    throw new Response("Access revoked or not found", { status: 404 });
  }

  const entry = entitlement.files.find((f) => f.id === params.entitlementFileId);
  if (!entry) {
    throw new Response("File not found on entitlement", { status: 404 });
  }

  const file = entry.productFile;
  if (params.mode === "download" && (file.hideDownload || file.streamOnly)) {
    throw new Response("Download disabled for this file", { status: 403 });
  }

  await trackFileEvent({
    shop: entitlement.shop,
    entitlementFileId: entry.id,
    entitlementId: entitlement.id,
    orderId: entitlement.orderId,
    type:
      params.mode === "download"
        ? "download"
        : params.mode === "stream"
          ? "stream"
          : "view",
  });

  const isPdf =
    file.mimeType === "application/pdf" ||
    file.fileName.toLowerCase().endsWith(".pdf");

  if (isPdf && file.stampPdf && entitlement.customerEmail) {
    let bytes = await getBytesWithFallback(file.r2Key);
    bytes = await stampPdf({
      bytes,
      orderLabel:
        entitlement.orderName || entitlement.orderNumber || entitlement.orderId,
      email: entitlement.customerEmail,
      tilt: file.stampTilt,
    });
    return {
      kind: "bytes" as const,
      bytes,
      fileName: file.fileName,
      mimeType: "application/pdf",
    };
  }

  const url = await signedUrlWithFallback(file.r2Key, 60 * 15, file.fileName);
  return {
    kind: "redirect" as const,
    url,
    fileName: file.fileName,
    mimeType: file.mimeType,
  };
}
