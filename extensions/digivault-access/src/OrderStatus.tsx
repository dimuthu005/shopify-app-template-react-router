import "@shopify/ui-extensions/preact";
import { render } from "preact";
import { useEffect, useState } from "preact/hooks";

export default function extension() {
  render(<Extension />, document.body);
}

function Extension() {
  const [state, setState] = useState<{
    hasDigital?: boolean;
    buttonLabel?: string;
    accessUrl?: string;
    proxyUrl?: string;
    licenseKey?: string | null;
    emailSent?: boolean;
    showEmailDeliveryStatus?: boolean;
  }>({});

  useEffect(() => {
    async function load() {
      try {
        const orderId = shopify.order?.value?.id;
        const shopDomain = shopify.shop?.myshopifyDomain;
        const settings = (shopify.settings?.value || {}) as {
          app_url?: string;
        };
        const base = String(settings.app_url || "").replace(/\/$/, "");
        if (!orderId || !shopDomain || !base) return;

        const token = await shopify.sessionToken.get();
        const res = await fetch(
          `${base}/api/extensions/access?shop=${encodeURIComponent(shopDomain)}&orderId=${encodeURIComponent(String(orderId))}`,
          { headers: { Authorization: `Bearer ${token}` } },
        );
        if (!res.ok) return;
        setState(await res.json());
      } catch (error) {
        console.error("DigiVault order-status load failed", error);
      }
    }
    load();
  }, []);

  if (!state.hasDigital) return null;

  return (
    <s-banner heading="Your content is ready" tone="success">
      <s-stack direction="block" gap="base">
        <s-text>Files and license key are available for this order.</s-text>
        {state.licenseKey ? <s-text>License key: {state.licenseKey}</s-text> : null}
        {state.showEmailDeliveryStatus ? (
          <s-text>
            Email delivery: {state.emailSent ? "sent" : "pending / logged"}
          </s-text>
        ) : null}
        <s-button href={state.proxyUrl || state.accessUrl || "#"}>
          {state.buttonLabel || "Access Content"}
        </s-button>
      </s-stack>
    </s-banner>
  );
}
