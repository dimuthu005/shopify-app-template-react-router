import type {
  ActionFunctionArgs,
  HeadersFunction,
  LoaderFunctionArgs,
} from "react-router";
import { Form, useLoaderData } from "react-router";
import { authenticate } from "../shopify.server";
import { boundary } from "@shopify/shopify-app-react-router/server";
import {
  getShopSettings,
  markOnboarding,
  updateShopSettings,
} from "../services/shop.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const settings = await getShopSettings(session.shop);
  return { settings };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const form = await request.formData();

  await updateShopSettings(session.shop, {
    senderName: String(form.get("senderName") || "DigiVault Store"),
    senderEmail: String(form.get("senderEmail") || "") || null,
    replyToEmail: String(form.get("replyToEmail") || "") || null,
    receiverEmail: String(form.get("receiverEmail") || "") || null,
    portalButtonLabel: String(form.get("portalButtonLabel") || "Access Content"),
  });
  await markOnboarding(session.shop, "emailBranding", true);

  return { ok: true };
};

export default function EmailsPage() {
  const { settings } = useLoaderData<typeof loader>();

  return (
    <s-page heading="Emails">
      <div className="dv-shell dv-stack-lg">
        <section className="dv-hero">
          <p className="dv-brand">DigiVault</p>
          <p className="dv-hero-copy">
            Brand the delivery email buyers receive after payment — sender,
            reply-to, and access button label.
          </p>
        </section>

        <section className="dv-panel">
          <h2 className="dv-panel-title">General settings</h2>
          <Form method="post" className="dv-form">
            <label className="dv-field">
              Sender name
              <input
                type="text"
                name="senderName"
                defaultValue={settings.senderName}
              />
            </label>
            <label className="dv-field">
              Sender email
              <input
                type="email"
                name="senderEmail"
                defaultValue={settings.senderEmail || ""}
                placeholder="support@yourdomain.com"
              />
            </label>
            <p className="dv-page-intro">
              Domain verification in Resend is required for a custom sender
              address.
            </p>
            <label className="dv-field">
              Reply-to email
              <input
                type="email"
                name="replyToEmail"
                defaultValue={settings.replyToEmail || ""}
              />
            </label>
            <label className="dv-field">
              Receiver email (app notifications)
              <input
                type="email"
                name="receiverEmail"
                defaultValue={settings.receiverEmail || ""}
              />
            </label>
            <label className="dv-field">
              Access button label
              <input
                type="text"
                name="portalButtonLabel"
                defaultValue={settings.portalButtonLabel}
              />
            </label>
            <button type="submit" className="dv-btn dv-btn-primary">
              Save email settings
            </button>
          </Form>
        </section>

        <section className="dv-panel">
          <h2 className="dv-panel-title">Automatic email template</h2>
          <div className="dv-soft-row" style={{ flexDirection: "column", alignItems: "flex-start" }}>
            <p className="dv-product-title">
              Confirmation #ORDER. Thank you, Customer!
            </p>
            <p className="dv-product-meta">
              Your content is ready. Click the button below to access your
              content.
            </p>
            <span className="dv-btn dv-btn-primary" style={{ marginTop: "0.5rem" }}>
              {settings.portalButtonLabel}
            </span>
          </div>
        </section>
      </div>
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
