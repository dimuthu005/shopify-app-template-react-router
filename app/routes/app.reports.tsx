import type { HeadersFunction, LoaderFunctionArgs } from "react-router";
import { useLoaderData } from "react-router";
import { authenticate } from "../shopify.server";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { getReports } from "../services/analytics.server";
import { planAllows } from "../services/billing.server";
import { getShopSettings } from "../services/shop.server";
import { DvNavButton } from "../components/DvLink";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const settings = await getShopSettings(session.shop);
  if (!planAllows(settings.plan, "reports")) {
    return { locked: true as const, reports: null };
  }
  const reports = await getReports(session.shop, 30);
  return { locked: false as const, reports };
};

export default function ReportsPage() {
  const data = useLoaderData<typeof loader>();

  if (data.locked || !data.reports) {
    return (
      <s-page heading="Reports">
        <div className="dv-shell dv-stack-lg">
          <section className="dv-hero">
            <p className="dv-brand">DigiVault</p>
            <p className="dv-hero-copy">
              Delivery analytics are available on Pro and Unlimited.
            </p>
            <div className="dv-cta-row">
              <DvNavButton className="dv-btn dv-btn-primary" to="/app/billing">
                View plans
              </DvNavButton>
            </div>
          </section>
        </div>
      </s-page>
    );
  }

  const { reports } = data;
  const max = Math.max(
    1,
    ...reports.chart.map((c: { downloads: number; streams: number }) =>
      Math.max(c.downloads, c.streams),
    ),
  );

  return (
    <s-page heading="Reports">
      <div className="dv-shell dv-stack-lg">
        <section className="dv-hero">
          <p className="dv-brand">DigiVault</p>
          <p className="dv-hero-copy">
            See how buyers open, download, and stream the files you deliver.
          </p>
        </section>

        <section className="dv-panel">
          <h2 className="dv-panel-title">Performance</h2>
          <div className="dv-metrics">
            <div className="dv-metric">
              <p className="dv-metric-value">{reports.totalDigitalSales}</p>
              <p className="dv-metric-label">Digital sales</p>
            </div>
            <div className="dv-metric">
              <p className="dv-metric-value">{reports.orders}</p>
              <p className="dv-metric-label">Orders</p>
            </div>
            <div className="dv-metric">
              <p className="dv-metric-value">{reports.downloads}</p>
              <p className="dv-metric-label">Downloads</p>
            </div>
            <div className="dv-metric">
              <p className="dv-metric-value">{reports.streams}</p>
              <p className="dv-metric-label">Streams</p>
            </div>
          </div>
        </section>

        <section className="dv-panel">
          <h2 className="dv-panel-title">Downloads & streams — last 30 days</h2>
          <p className="dv-panel-sub">
            Teal = downloads · Light teal = streams
          </p>
          <div
            style={{
              display: "flex",
              alignItems: "flex-end",
              gap: 4,
              height: 160,
              overflowX: "auto",
              paddingBottom: 8,
            }}
          >
            {reports.chart.map(
              (point: {
                date: string;
                downloads: number;
                streams: number;
              }) => (
                <div
                  key={point.date}
                  title={`${point.date}: ${point.downloads} downloads, ${point.streams} streams`}
                  style={{ display: "flex", gap: 2, alignItems: "flex-end" }}
                >
                  <div
                    style={{
                      width: 6,
                      height: `${(point.downloads / max) * 140}px`,
                      background: "var(--dv-brand)",
                      borderRadius: 2,
                      minHeight: point.downloads ? 4 : 0,
                    }}
                  />
                  <div
                    style={{
                      width: 6,
                      height: `${(point.streams / max) * 140}px`,
                      background: "var(--dv-highlight)",
                      borderRadius: 2,
                      minHeight: point.streams ? 4 : 0,
                    }}
                  />
                </div>
              ),
            )}
          </div>
        </section>
      </div>
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
