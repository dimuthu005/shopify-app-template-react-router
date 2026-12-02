export const PLANS = [
  {
    code: "free",
    name: "Free",
    price: 0,
    trialDays: 0,
    storageGb: 1,
    features: ["Up to 1 GB storage", "Basic delivery", "Download portal"],
  },
  {
    code: "pro",
    name: "Pro",
    price: 9.99,
    trialDays: 7,
    storageGb: 50,
    features: [
      "50 GB storage",
      "License keys",
      "PDF stamping",
      "Reports",
      "Branded emails",
    ],
  },
  {
    code: "unlimited",
    name: "Unlimited",
    price: 29.99,
    trialDays: 7,
    storageGb: 500,
    features: [
      "500 GB storage",
      "Streaming viewers",
      "Migration tools",
      "Priority support",
      "Custom sender email",
    ],
  },
] as const;

export type PlanCode = (typeof PLANS)[number]["code"];

export function getPlan(code: string) {
  return PLANS.find((p) => p.code === code) || PLANS[0];
}

export function planAllows(code: string, feature: string) {
  const plan = getPlan(code);
  if (plan.code === "unlimited") return true;
  if (plan.code === "pro") {
    const unlimitedOnly = [
      "migration",
      "priority_support",
      "custom_sender",
      "streaming",
    ];
    return !unlimitedOnly.includes(feature);
  }
  // free
  return ["basic_delivery", "portal", "upload"].includes(feature);
}

export function storageLimitBytes(planCode: string) {
  return getPlan(planCode).storageGb * 1024 * 1024 * 1024;
}

export async function getUsedStorageBytes(shop: string) {
  const prisma = (await import("../db.server")).default;
  const agg = await prisma.productFile.aggregate({
    where: { shop },
    _sum: { sizeBytes: true },
  });
  return agg._sum.sizeBytes || 0;
}

export async function assertStorageAllows(shop: string, planCode: string, extraBytes: number) {
  const used = await getUsedStorageBytes(shop);
  const limit = storageLimitBytes(planCode);
  if (used + extraBytes > limit) {
    return {
      ok: false as const,
      error: `Storage limit reached for your ${getPlan(planCode).name} plan (${getPlan(planCode).storageGb} GB). Upgrade to upload more.`,
    };
  }
  return { ok: true as const };
}

export type SubscriptionChargeResult =
  | { ok: true; free: true; confirmationUrl: null }
  | {
      ok: true;
      free: false;
      confirmationUrl: string;
      subscriptionId: string;
    }
  | {
      ok: false;
      code: "public_distribution_required" | "billing_failed";
      message: string;
    };

/** Shopify only allows Billing API charges for apps with public distribution. */
export function isPublicDistributionRequiredError(message: string) {
  return /public distribution/i.test(message);
}

export async function createSubscriptionCharge(
  admin: {
    graphql: (
      query: string,
      options?: { variables?: Record<string, unknown> },
    ) => Promise<Response>;
  },
  params: {
    planCode: PlanCode;
    returnUrl: string;
    test?: boolean;
  },
): Promise<SubscriptionChargeResult> {
  const plan = getPlan(params.planCode);
  if (plan.price === 0) {
    return { ok: true, confirmationUrl: null, free: true };
  }

  const response = await admin.graphql(
    `#graphql
      mutation AppSubscriptionCreate($name: String!, $returnUrl: URL!, $trialDays: Int, $test: Boolean, $lineItems: [AppSubscriptionLineItemInput!]!) {
        appSubscriptionCreate(
          name: $name
          returnUrl: $returnUrl
          trialDays: $trialDays
          test: $test
          lineItems: $lineItems
        ) {
          confirmationUrl
          appSubscription {
            id
          }
          userErrors {
            field
            message
          }
        }
      }`,
    {
      variables: {
        name: `DigiVault ${plan.name}`,
        returnUrl: params.returnUrl,
        trialDays: plan.trialDays,
        test: params.test ?? true,
        lineItems: [
          {
            plan: {
              appRecurringPricingDetails: {
                price: { amount: plan.price, currencyCode: "USD" },
                interval: "EVERY_30_DAYS",
              },
            },
          },
        ],
      },
    },
  );

  const json = await response.json();
  const payload = json.data?.appSubscriptionCreate;
  const userErrors = payload?.userErrors ?? [];
  if (userErrors.length) {
    const message = userErrors
      .map((e: { message: string }) => e.message)
      .join(", ");
    return {
      ok: false,
      code: isPublicDistributionRequiredError(message)
        ? "public_distribution_required"
        : "billing_failed",
      message,
    };
  }

  if (!payload?.confirmationUrl) {
    return {
      ok: false,
      code: "billing_failed",
      message: "Shopify did not return a confirmation URL for this charge.",
    };
  }

  return {
    ok: true,
    free: false,
    confirmationUrl: payload.confirmationUrl as string,
    subscriptionId: (payload.appSubscription?.id as string) || "",
  };
}

export async function activatePlanLocally(
  shop: string,
  planCode: PlanCode,
  options?: { shopifyChargeId?: string | null },
) {
  const { markOnboarding, updateShopSettings } = await import("./shop.server");
  const prisma = (await import("../db.server")).default;

  await updateShopSettings(shop, { plan: planCode });
  await prisma.billingSubscription.upsert({
    where: { shop },
    create: {
      shop,
      planCode,
      status: "active",
      shopifyChargeId: options?.shopifyChargeId ?? null,
    },
    update: {
      planCode,
      status: "active",
      ...(options && "shopifyChargeId" in options
        ? { shopifyChargeId: options.shopifyChargeId }
        : {}),
    },
  });
  await markOnboarding(shop, "planSelected", true);
}
