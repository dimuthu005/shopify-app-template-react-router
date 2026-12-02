import type { ActionFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";
import { processPaidOrder } from "../services/orders.server";
import { markOnboarding } from "../services/shop.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  const { shop, topic, payload, admin } = await authenticate.webhook(request);
  console.log(`[DigiVault] ${topic} for ${shop}`);

  await processPaidOrder(shop, payload as never, admin);
  // Onboarding checklist: first paid order marks delivery verified (not "go live")
  await markOnboarding(shop, "testOrder", true);

  return new Response();
};
