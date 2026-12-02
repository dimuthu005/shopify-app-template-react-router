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
  }>({});

  useEffect(() => {
    async function load() {
      try {
        const orderId = shopify.orderConfirmation?.value?.order?.id;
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
        console.error("DigiVault thank-you load failed", error);
      }
    }
    load();
  }, []);

  if (!state.hasDigital) return null;

  return (
    <s-banner heading="Your content is ready" tone="success">
      <s-stack direction="block" gap="base">
        <s-text>Click the button below to access your digital files.</s-text>
        {state.licenseKey ? (
          <s-text>License key issued: {state.licenseKey}</s-text>
        ) : null}
        <s-button href={state.proxyUrl || state.accessUrl || "#"}>
          {state.buttonLabel || "Access Content"}
        </s-button>
      </s-stack>
    </s-banner>
  );
}
