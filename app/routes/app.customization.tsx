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
    autoFulfillDigital: form.get("autoFulfillDigital") === "on",
    fulfillPhysicalWhenMixed: form.get("fulfillPhysicalWhenMixed") === "on",
    allowBuyerUploads: form.get("allowBuyerUploads") === "on",
    portalButtonLabel: String(form.get("portalButtonLabel") || "Access Content"),
    showDigitalOnThankYou: form.get("showDigitalOnThankYou") === "on",
    showDigitalOnOrderStatus: form.get("showDigitalOnOrderStatus") === "on",
    showEmailDeliveryStatus: form.get("showEmailDeliveryStatus") === "on",
  });

  await markOnboarding(session.shop, "thankYouBlock", true);
  await markOnboarding(session.shop, "accountButton", true);
  await markOnboarding(session.shop, "portalCustomized", true);

  return { ok: true };
};

export default function CustomizationPage() {
  const { settings } = useLoaderData<typeof loader>();

  return (
    <s-page heading="Customization">
      <div className="dv-shell dv-stack-lg">
        <section className="dv-hero">
          <p className="dv-brand">DigiVault</p>
          <p className="dv-hero-copy">
            Control fulfillment, portal labels, and where buyers see their
            digital content after checkout.
          </p>
        </section>

        <Form method="post" className="dv-stack-lg">
          <section className="dv-panel">
            <h2 className="dv-panel-title">Fulfillment</h2>
            <div className="dv-form">
              <label className="dv-check">
                <input
                  type="checkbox"
                  name="autoFulfillDigital"
                  defaultChecked={settings.autoFulfillDigital}
                />
                Mark digital items fulfilled automatically
              </label>
              <p className="dv-page-intro">
                Items with files attached are marked as Fulfilled after payment.
              </p>
              <label className="dv-check">
                <input
                  type="checkbox"
                  name="fulfillPhysicalWhenMixed"
                  defaultChecked={settings.fulfillPhysicalWhenMixed}
                />
                Fulfill the physical item (mixed carts)
              </label>
              <label className="dv-check">
                <input
                  type="checkbox"
                  name="allowBuyerUploads"
                  defaultChecked={settings.allowBuyerUploads}
                />
                Let buyers upload their own file per order
              </label>
            </div>
          </section>

          <section className="dv-panel">
            <h2 className="dv-panel-title">Thank you & order status</h2>
            <div className="dv-form">
              <label className="dv-field">
                Button label
                <input
                  type="text"
                  name="portalButtonLabel"
                  defaultValue={settings.portalButtonLabel}
                />
              </label>
              <label className="dv-check">
                <input
                  type="checkbox"
                  name="showDigitalOnThankYou"
                  defaultChecked={settings.showDigitalOnThankYou}
                />
                Show digital content on thank you page
              </label>
              <label className="dv-check">
                <input
                  type="checkbox"
                  name="showDigitalOnOrderStatus"
                  defaultChecked={settings.showDigitalOnOrderStatus}
                />
                Show digital content on order status
              </label>
              <label className="dv-check">
                <input
                  type="checkbox"
                  name="showEmailDeliveryStatus"
                  defaultChecked={settings.showEmailDeliveryStatus}
                />
                Show email delivery status
              </label>
              <p className="dv-page-intro">
                After saving, add DigiVault blocks in Checkout / Customer account
                editor.
              </p>
              <button type="submit" className="dv-btn dv-btn-primary">
                Save customization
              </button>
            </div>
          </section>
        </Form>
      </div>
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
