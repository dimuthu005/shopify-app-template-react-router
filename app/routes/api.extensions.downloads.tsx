import type { LoaderFunctionArgs } from "react-router";
import prisma from "../db.server";
import { authenticate } from "../shopify.server";

function shopFromDest(dest: string) {
  try {
    return new URL(dest).hostname.toLowerCase();
  } catch {
    return dest.replace(/^https?:\/\//, "").toLowerCase();
  }
}

function customerIdFromSub(sub: string) {
  if (!sub) return null;
  if (sub.startsWith("gid://")) {
    const parts = sub.split("/");
    return parts[parts.length - 1] || null;
  }
  return sub;
}

/** Customer account extension: list active downloads for the signed-in customer. */
export const loader = async ({ request }: LoaderFunctionArgs) => {
  let sessionToken;
  let cors: (response: Response) => Response;

  try {
    const auth = await authenticate.public.customerAccount(request);
    sessionToken = auth.sessionToken;
    cors = auth.cors;
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const shop = shopFromDest(sessionToken.dest);
  const customerId = customerIdFromSub(sessionToken.sub || "");
  if (!customerId) {
    return cors(
      Response.json({
        downloads: [],
        message: "Sign in to see downloads for your purchases.",
      }),
    );
  }

  const entitlements = await prisma.entitlement.findMany({
    where: {
      shop,
      status: "active",
      OR: [
        { customerId },
        { customerId: `gid://shopify/Customer/${customerId}` },
      ],
    },
    orderBy: { createdAt: "desc" },
    take: 20,
    include: { files: true },
  });

  const appUrl = process.env.SHOPIFY_APP_URL || "";

  return cors(
    Response.json({
      downloads: entitlements.map((e) => ({
        orderName: e.orderName || e.orderNumber || e.orderId,
        fileCount: e.files.length,
        licenseKey: e.licenseKeyValue,
        accessUrl: `${appUrl}/portal/${e.accessToken}`,
        proxyUrl: `https://${shop}/apps/digivault/portal/${e.accessToken}`,
      })),
    }),
  );
};
