import type { LoaderFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";
import { getPortalByToken } from "../services/portal.server";

/**
 * App proxy entry: /apps/digivault/* → /proxy/*
 * Example: /apps/digivault/portal/:token
 */
export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  await authenticate.public.appProxy(request);

  const path = params["*"] || "";
  const portalMatch = path.match(/^portal\/([^/]+)/);
  if (!portalMatch) {
    return new Response("DigiVault proxy OK", {
      headers: { "Content-Type": "text/plain" },
    });
  }

  const token = portalMatch[1];
  const entitlement = await getPortalByToken(token);
  if (!entitlement || entitlement.status !== "active") {
    return new Response("Invalid or revoked access link", { status: 404 });
  }

  // Serve a lightweight Liquid-friendly HTML fragment / page
  const appUrl = process.env.SHOPIFY_APP_URL || "";
  return Response.redirect(`${appUrl}/portal/${token}`, 302);
};
