import "@shopify/ui-extensions/preact";
import { render } from "preact";
import { useEffect, useState } from "preact/hooks";

export default function extension() {
  render(<Extension />, document.body);
}

type DownloadRow = {
  orderName?: string;
  fileCount?: number;
  licenseKey?: string | null;
  accessUrl?: string;
  proxyUrl?: string;
};

function Extension() {
  const domain = shopify.shop?.myshopifyDomain;
  const [downloads, setDownloads] = useState<DownloadRow[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const settings = (shopify.settings?.value || {}) as { app_url?: string };
        const base = String(settings.app_url || "").replace(/\/$/, "");
        const shopDomain = shopify.shop?.myshopifyDomain;
        if (!base || !shopDomain) {
          setMessage(
            "Ask the store to set DigiVault app URL on this account block, or open Access Content from an order.",
          );
          setLoaded(true);
          return;
        }

        const token = await shopify.sessionToken.get();
        const res = await fetch(
          `${base}/api/extensions/downloads?shop=${encodeURIComponent(shopDomain)}`,
          { headers: { Authorization: `Bearer ${token}` } },
        );
        if (!res.ok) {
          setMessage(
            "Downloads appear after purchase. Open an order for Access Content, or use the link in your delivery email.",
          );
          setLoaded(true);
          return;
        }
        const json = (await res.json()) as {
          downloads?: DownloadRow[];
          message?: string;
        };
        setDownloads(json.downloads || []);
        if (json.message) setMessage(json.message);
      } catch {
        setMessage(
          "Downloads appear after purchase. Open an order status page or use your delivery email link.",
        );
      } finally {
        setLoaded(true);
      }
    }
    load();
  }, []);

  return (
    <s-page heading="My downloads">
      <s-section>
        <s-stack direction="block" gap="base">
          {!loaded ? <s-text>Loading your DigiVault downloads…</s-text> : null}
          {loaded && downloads.length === 0 ? (
            <s-text>
              {message ||
                "No digital downloads yet. After you buy a digital product, files appear here and in your delivery email."}
            </s-text>
          ) : null}
          {downloads.map((row) => (
            <s-stack key={row.accessUrl || row.orderName} direction="block" gap="base">
              <s-text>
                {row.orderName || "Order"} · {row.fileCount || 0} file(s)
              </s-text>
              {row.licenseKey ? (
                <s-text>License key: {row.licenseKey}</s-text>
              ) : null}
              <s-button href={row.proxyUrl || row.accessUrl || "#"}>
                Access Content
              </s-button>
            </s-stack>
          ))}
          {domain ? (
            <s-button href={`https://${domain}/account/orders`}>
              View orders
            </s-button>
          ) : null}
        </s-stack>
      </s-section>
    </s-page>
  );
}
