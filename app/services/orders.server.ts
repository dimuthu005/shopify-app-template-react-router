import { nanoid } from "nanoid";
import prisma from "../db.server";
import { assignLicenseKey } from "./licenses.server";
import { sendDeliveryEmail } from "./email.server";
import { ensureShopSettings } from "./shop.server";

type PaidOrderPayload = {
  id: number | string;
  admin_graphql_api_id?: string;
  name?: string;
  order_number?: number | string;
  email?: string;
  contact_email?: string;
  customer?: {
    id?: number | string;
    email?: string;
    first_name?: string;
    last_name?: string;
  };
  line_items?: Array<{
    id?: number | string;
    product_id?: number | string | null;
    variant_id?: number | string | null;
    title?: string;
    quantity?: number;
    requires_shipping?: boolean;
    fulfillment_status?: string | null;
  }>;
};

function gid(resource: string, id: string | number) {
  const raw = String(id);
  if (raw.startsWith("gid://")) return raw;
  return `gid://shopify/${resource}/${raw}`;
}

export async function processPaidOrder(
  shop: string,
  order: PaidOrderPayload,
  admin?: {
    graphql: (query: string, options?: { variables?: Record<string, unknown> }) => Promise<Response>;
  },
) {
  const settings = await ensureShopSettings(shop);
  const orderId = gid("Order", order.admin_graphql_api_id || order.id);
  const customerEmail =
    order.email || order.contact_email || order.customer?.email || null;

  const lineItems = order.line_items || [];
  const createdEntitlements = [];

  for (const line of lineItems) {
    if (!line.product_id) continue;
    const productId = gid("Product", line.product_id);
    const variantId = line.variant_id ? gid("ProductVariant", line.variant_id) : null;

    const files = await prisma.productFile.findMany({
      where: {
        shop,
        productId,
        OR: variantId
          ? [{ variantId: null }, { variantId }]
          : [{ variantId: null }],
      },
      orderBy: { sortOrder: "asc" },
    });

    if (!files.length) continue;

    const existing = await prisma.entitlement.findFirst({
      where: {
        shop,
        orderId,
        lineItemId: line.id ? String(line.id) : undefined,
        productId,
      },
    });
    if (existing) {
      createdEntitlements.push(existing);
      continue;
    }

    const licenseKeyValue = await assignLicenseKey(shop, productId, orderId);
    const accessToken = nanoid(32);

    const entitlement = await prisma.entitlement.create({
      data: {
        shop,
        orderId,
        orderName: order.name || undefined,
        orderNumber: order.order_number ? String(order.order_number) : undefined,
        lineItemId: line.id ? String(line.id) : undefined,
        productId,
        variantId,
        customerEmail,
        customerId: order.customer?.id ? String(order.customer.id) : undefined,
        accessToken,
        licenseKeyValue: licenseKeyValue || undefined,
        status: "active",
        files: {
          create: files.map((f) => ({
            productFileId: f.id,
          })),
        },
      },
      include: { files: true },
    });

    await prisma.deliveryEvent.create({
      data: {
        shop,
        entitlementId: entitlement.id,
        orderId,
        type: "entitlement_created",
        metaJson: JSON.stringify({ productId, fileCount: files.length }),
      },
    });

    createdEntitlements.push(entitlement);
  }

  if (!createdEntitlements.length) {
    return { processed: 0 };
  }

  // Auto-fulfill digital lines
  if (settings.autoFulfillDigital && admin) {
    try {
      await fulfillDigitalOrder(admin, orderId, settings.fulfillPhysicalWhenMixed);
      for (const e of createdEntitlements) {
        await prisma.entitlement.update({
          where: { id: e.id },
          data: { fulfilledAt: new Date() },
        });
        await prisma.deliveryEvent.create({
          data: {
            shop,
            entitlementId: e.id,
            orderId,
            type: "fulfilled",
          },
        });
      }
    } catch (error) {
      console.error("Auto-fulfill failed", error);
    }
  }

  // Email
  if (settings.sendEmailAfterPayment && customerEmail) {
    const primary = createdEntitlements[0];
    const customerName = [order.customer?.first_name, order.customer?.last_name]
      .filter(Boolean)
      .join(" ");
    try {
      await sendDeliveryEmail({
        settings,
        to: customerEmail,
        orderName: order.name || `#${order.order_number || ""}`,
        customerName,
        accessToken: primary.accessToken,
      });
      await prisma.entitlement.update({
        where: { id: primary.id },
        data: { emailSentAt: new Date() },
      });
    } catch (error) {
      console.error("Delivery email failed", error);
    }
  }

  return { processed: createdEntitlements.length, entitlements: createdEntitlements };
}

async function fulfillDigitalOrder(
  admin: {
    graphql: (query: string, options?: { variables?: Record<string, unknown> }) => Promise<Response>;
  },
  orderId: string,
  fulfillPhysicalWhenMixed: boolean,
) {
  const orderQuery = await admin.graphql(
    `#graphql
      query DigiVaultFulfillmentOrder($id: ID!) {
        order(id: $id) {
          id
          fulfillmentOrders(first: 10) {
            nodes {
              id
              status
              lineItems(first: 50) {
                nodes {
                  id
                  remainingQuantity
                  lineItem {
                    id
                    requiresShipping
                  }
                }
              }
            }
          }
        }
      }`,
    { variables: { id: orderId } },
  );

  const orderJson = await orderQuery.json();
  const fulfillmentOrders = orderJson.data?.order?.fulfillmentOrders?.nodes || [];

  for (const fo of fulfillmentOrders) {
    if (fo.status === "CLOSED") continue;
    const lineItems = (fo.lineItems?.nodes || [])
      .filter((li: { remainingQuantity: number; lineItem: { requiresShipping: boolean } }) => {
        if (li.remainingQuantity <= 0) return false;
        if (fulfillPhysicalWhenMixed) return true;
        return !li.lineItem?.requiresShipping;
      })
      .map((li: { id: string; remainingQuantity: number }) => ({
        id: li.id,
        quantity: li.remainingQuantity,
      }));

    if (!lineItems.length) continue;

    await admin.graphql(
      `#graphql
        mutation DigiVaultFulfill($fulfillment: FulfillmentV2Input!) {
          fulfillmentCreateV2(fulfillment: $fulfillment) {
            fulfillment { id }
            userErrors { message }
          }
        }`,
      {
        variables: {
          fulfillment: {
            lineItemsByFulfillmentOrder: [
              {
                fulfillmentOrderId: fo.id,
                fulfillmentOrderLineItems: lineItems,
              },
            ],
            notifyCustomer: false,
          },
        },
      },
    );
  }
}

export async function revokeOrderEntitlements(shop: string, orderIdRaw: string | number) {
  const orderId = gid("Order", orderIdRaw);
  await prisma.entitlement.updateMany({
    where: { shop, orderId },
    data: { status: "revoked" },
  });
  await prisma.deliveryEvent.create({
    data: {
      shop,
      orderId,
      type: "revoked",
    },
  });
}
