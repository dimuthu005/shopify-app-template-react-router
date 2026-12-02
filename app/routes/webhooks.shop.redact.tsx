import type { ActionFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";
import { redactShopData } from "../services/gdpr.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  const { shop, topic } = await authenticate.webhook(request);

  await redactShopData(shop);

  console.log(`[DigiVault] ${topic} completed for ${shop}`);
  return new Response();
};
