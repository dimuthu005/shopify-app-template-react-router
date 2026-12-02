import type { ActionFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";
import { revokeOrderEntitlements } from "../services/orders.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  const { shop, topic, payload } = await authenticate.webhook(request);
  console.log(`[DigiVault] ${topic} for ${shop}`);

  const order = payload as { id?: number | string; admin_graphql_api_id?: string };
  if (order?.admin_graphql_api_id || order?.id) {
    await revokeOrderEntitlements(shop, order.admin_graphql_api_id || order.id!);
  }

  return new Response();
};
