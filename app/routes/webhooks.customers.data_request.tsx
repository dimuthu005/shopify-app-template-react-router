import type { ActionFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";
import { collectCustomerDataRequest } from "../services/gdpr.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  const { shop, topic, payload } = await authenticate.webhook(request);
  const body = payload as {
    customer?: { id?: number; email?: string };
    orders_requested?: number[];
  };

  await collectCustomerDataRequest({
    shop,
    customer: body.customer,
    ordersRequested: body.orders_requested,
  });

  console.log(`[DigiVault] ${topic} acknowledged for ${shop}`);
  return new Response();
};
