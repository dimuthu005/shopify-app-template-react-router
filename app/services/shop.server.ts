import prisma from "../db.server";

export const DEFAULT_ONBOARDING = {
  planSelected: false,
  thankYouBlock: false,
  accountButton: false,
  emailBranding: false,
  portalCustomized: false,
  translation: false,
  testOrder: false,
  goLive: false,
};

export async function ensureShopSettings(shop: string) {
  const settings = await prisma.shopSettings.upsert({
    where: { shop },
    create: {
      shop,
      onboardingJson: JSON.stringify(DEFAULT_ONBOARDING),
    },
    update: {},
  });

  await prisma.billingSubscription.upsert({
    where: { shop },
    create: {
      shop,
      planCode: settings.plan,
      status: "active",
    },
    update: {},
  });

  return settings;
}

export async function getShopSettings(shop: string) {
  return ensureShopSettings(shop);
}

export async function updateShopSettings(
  shop: string,
  data: Partial<{
    plan: string;
    autoFulfillDigital: boolean;
    fulfillPhysicalWhenMixed: boolean;
    allowBuyerUploads: boolean;
    sendEmailAfterPayment: boolean;
    senderName: string;
    senderEmail: string | null;
    replyToEmail: string | null;
    receiverEmail: string | null;
    portalButtonLabel: string;
    showDigitalOnThankYou: boolean;
    showDigitalOnOrderStatus: boolean;
    showEmailDeliveryStatus: boolean;
    onboardingJson: string;
  }>,
) {
  await ensureShopSettings(shop);
  return prisma.shopSettings.update({
    where: { shop },
    data,
  });
}

export function parseOnboarding(json: string) {
  try {
    return { ...DEFAULT_ONBOARDING, ...JSON.parse(json) };
  } catch {
    return { ...DEFAULT_ONBOARDING };
  }
}

export async function markOnboarding(shop: string, key: keyof typeof DEFAULT_ONBOARDING, value = true) {
  const settings = await ensureShopSettings(shop);
  const onboarding = parseOnboarding(settings.onboardingJson);
  onboarding[key] = value;
  return updateShopSettings(shop, { onboardingJson: JSON.stringify(onboarding) });
}
