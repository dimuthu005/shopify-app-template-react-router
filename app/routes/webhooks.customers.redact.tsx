import type { ActionFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";
import { redactCustomerData } from "../services/gdpr.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  const { shop, topic, payload } = await authenticate.webhook(request);
  const body = payload as {
    customer?: { id?: number; email?: string };
  };

  await redactCustomerData({ shop, customer: body.customer });

  console.log(`[DigiVault] ${topic} completed for ${shop}`);
  return new Response();
};
