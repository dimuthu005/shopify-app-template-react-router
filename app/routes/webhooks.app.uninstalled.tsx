import type { ActionFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";
import db from "../db.server";

export const action = async ({ request }: ActionFunctionArgs) => {
  const { shop, session, topic } = await authenticate.webhook(request);

  console.log(`[DigiVault] ${topic} for ${shop}`);

  if (session) {
    await db.session.deleteMany({ where: { shop } });
  }

  // Keep shop digital data for reinstall recovery; mark billing inactive
  await db.billingSubscription.updateMany({
    where: { shop },
    data: { status: "cancelled" },
  });

  return new Response();
};
