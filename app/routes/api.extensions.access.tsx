import type { LoaderFunctionArgs } from "react-router";
import type { JwtPayload } from "@shopify/shopify-api";
import prisma from "../db.server";
import { authenticate } from "../shopify.server";
import { getShopSettings } from "../services/shop.server";

function shopFromDest(dest: string) {
  try {
    const host = new URL(dest).hostname;
    return host.toLowerCase();
  } catch {
    return dest.replace(/^https?:\/\//, "").toLowerCase();
  }
}

function normalizeShop(value: string) {
  return value.replace(/^https?:\/\//, "").toLowerCase();
}

async function authenticateExtension(request: Request) {
  try {
    return await authenticate.public.checkout(request);
  } catch {
    return authenticate.public.customerAccount(request);
  }
}

/**
 * Called by thank-you / order-status / account UI extensions with session token.
 * Query: shop, orderId (gid or numeric)
 */
export const loader = async ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url);
  const shopParam = url.searchParams.get("shop");
  const orderIdRaw = url.searchParams.get("orderId");

  let sessionToken: JwtPayload;
  let cors: (response: Response) => Response;

  try {
    const auth = await authenticateExtension(request);
    sessionToken = auth.sessionToken;
    cors = auth.cors;
  } catch {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!shopParam || !orderIdRaw) {
    return cors(
      Response.json({ error: "shop and orderId required" }, { status: 400 }),
    );
  }

  const tokenShop = shopFromDest(sessionToken.dest);
  if (tokenShop !== normalizeShop(shopParam)) {
    return cors(Response.json({ error: "Shop mismatch" }, { status: 403 }));
  }

  const shop = normalizeShop(shopParam);
  const orderId = orderIdRaw.startsWith("gid://")
    ? orderIdRaw
    : `gid://shopify/Order/${orderIdRaw}`;

  const settings = await getShopSettings(shop);
  const entitlements = await prisma.entitlement.findMany({
    where: { shop, orderId, status: "active" },
    include: {
      files: { include: { productFile: true } },
    },
  });

  if (!entitlements.length) {
    return cors(
      Response.json({
        hasDigital: false,
        buttonLabel: settings.portalButtonLabel,
      }),
    );
  }

  const primary = entitlements[0];
  const appUrl = process.env.SHOPIFY_APP_URL || "";

  return cors(
    Response.json({
      hasDigital: true,
      buttonLabel: settings.portalButtonLabel,
      accessUrl: `${appUrl}/portal/${primary.accessToken}`,
      proxyUrl: `https://${shop}/apps/digivault/portal/${primary.accessToken}`,
      licenseKey: primary.licenseKeyValue,
      emailSent: Boolean(primary.emailSentAt),
      showEmailDeliveryStatus: settings.showEmailDeliveryStatus,
      fileCount: entitlements.reduce((n, e) => n + e.files.length, 0),
    }),
  );
};
