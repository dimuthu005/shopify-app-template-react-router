import { Resend } from "resend";
import prisma from "../db.server";
import type { ShopSettings } from "@prisma/client";

function getResend() {
  const key = process.env.RESEND_API_KEY;
  if (!key) return null;
  return new Resend(key);
}

export function buildAccessUrl(shop: string, accessToken: string) {
  return `https://${shop}/apps/digivault/portal/${accessToken}`;
}

export async function sendDeliveryEmail(params: {
  settings: ShopSettings;
  to: string;
  orderName: string;
  customerName?: string;
  accessToken: string;
}) {
  const { settings, to, orderName, customerName, accessToken } = params;
  const accessUrl = buildAccessUrl(settings.shop, accessToken);
  const buttonLabel = settings.portalButtonLabel || "Access Content";
  const greeting = customerName ? `Thank you, ${customerName}!` : "Thank you!";
  const subject = `Confirmation ${orderName}. Your content is ready`;

  const html = `
    <div style="font-family: system-ui, sans-serif; max-width: 560px; margin: 0 auto; color: #0f172a;">
      <h1 style="font-size: 22px; margin-bottom: 8px;">Confirmation ${orderName}. ${greeting}</h1>
      <p style="font-size: 15px; line-height: 1.5;">Your content is ready. Click the button below to access your content.</p>
      <p style="margin: 28px 0;">
        <a href="${accessUrl}" style="background:#0f766e;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600;display:inline-block;">
          ${buttonLabel}
        </a>
      </p>
      <p style="font-size: 12px; color: #64748b;">Sent by DigiVault on behalf of ${settings.senderName || settings.shop}</p>
    </div>
  `;

  const resend = getResend();
  if (!resend) {
    console.log("[DigiVault] email fallback (RESEND_API_KEY unset)");
    await prisma.deliveryEvent.create({
      data: {
        shop: settings.shop,
        type: "email_logged",
        metaJson: JSON.stringify({
          subject,
          mode: "fallback",
          hasRecipient: Boolean(to),
        }),
      },
    });
    return { ok: true, mode: "fallback" as const, accessUrl };
  }

  const fromAddress =
    settings.senderEmail ||
    process.env.RESEND_FROM_EMAIL ||
    "onboarding@resend.dev";
  const from = `${settings.senderName || "DigiVault"} <${fromAddress}>`;

  const result = await resend.emails.send({
    from,
    to: [to],
    replyTo: settings.replyToEmail || undefined,
    subject,
    html,
  });

  await prisma.deliveryEvent.create({
    data: {
      shop: settings.shop,
      type: "email_sent",
      metaJson: JSON.stringify({ to, subject, id: result.data?.id }),
    },
  });

  return { ok: true, mode: "resend" as const, accessUrl, id: result.data?.id };
}
