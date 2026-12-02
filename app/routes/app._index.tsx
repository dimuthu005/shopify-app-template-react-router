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
  parseOnboarding,
} from "../services/shop.server";
import { getReports } from "../services/analytics.server";
import { DvNavButton } from "../components/DvLink";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const settings = await getShopSettings(session.shop);
  const onboarding = parseOnboarding(settings.onboardingJson);
  const reports = await getReports(session.shop, 30);

  const tasks = [
    {
      key: "planSelected",
      label: "Choose a plan",
      done: onboarding.planSelected,
      href: "/app/billing",
    },
    {
      key: "thankYouBlock",
      label: "Thank you / order status block",
      done: onboarding.thankYouBlock,
      href: "/app/customization",
    },
    {
      key: "accountButton",
      label: "Customer account access button",
      done: onboarding.accountButton,
      href: "/app/customization",
    },
    {
      key: "emailBranding",
      label: "Brand delivery email",
      done: onboarding.emailBranding,
      href: "/app/emails",
      optional: true,
    },
    {
      key: "portalCustomized",
      label: "Customize download portal",
      done: onboarding.portalCustomized,
      href: "/app/customization",
      optional: true,
    },
    {
      key: "testOrder",
      label: "Place a test order",
      done: onboarding.testOrder,
      href: "/app/products",
      optional: true,
    },
    {
      key: "goLive",
      label: "Go live",
      done: onboarding.goLive,
      href: "/app/products",
    },
  ] as const;

  const completed = tasks.filter((t) => t.done).length;

  return { settings, tasks, completed, total: tasks.length, reports };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const form = await request.formData();
  const key = String(form.get("key") || "");
  if (key) {
    await markOnboarding(session.shop, key as "planSelected", true);
  }
  return { ok: true };
};

export default function Home() {
  const { tasks, completed, total, reports, settings } =
    useLoaderData<typeof loader>();
  const progress = Math.round((completed / Math.max(total, 1)) * 100);

  return (
    <s-page heading="Home">
      <div className="dv-shell dv-stack-lg">
        <section className="dv-hero">
          <p className="dv-brand">DigiVault</p>
          <p className="dv-hero-copy">
            Add files, pick a plan, done — no code, no theme edits. Anything
            digital. Delivered, protected.
          </p>
          <div className="dv-hero-meta">
            <span className="dv-chip">
              <span className="dv-chip-dot" />
              Plan: {settings.plan}
            </span>
            <span className="dv-chip">
              Setup {completed}/{total}
            </span>
          </div>
          <div className="dv-progress">
            <div className="dv-progress-label">
              <span>Live in a few clicks</span>
              <span>{progress}%</span>
            </div>
            <div className="dv-progress-track">
              <div
                className="dv-progress-fill"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
          <div className="dv-cta-row">
            <DvNavButton className="dv-btn dv-btn-primary" to="/app/products">
              Add digital files
            </DvNavButton>
            <DvNavButton className="dv-btn dv-btn-ghost" to="/app/billing">
              Review plan
            </DvNavButton>
          </div>
        </section>

        <div className="dv-home-grid">
          <section className="dv-panel">
            <h2 className="dv-panel-title">Setup checklist</h2>
            <p className="dv-panel-sub">
              Finish these once — DigiVault keeps delivery running after that.
            </p>
            <div className="dv-task-list">
              {tasks.map((task) => (
                <div className="dv-task" key={task.key}>
                  <div className="dv-task-main">
                    <span
                      className={`dv-status ${
                        task.done ? "dv-status-done" : "dv-status-todo"
                      }`}
                      aria-hidden="true"
                    >
                      {task.done ? "✓" : "·"}
                    </span>
                    <div>
                      <p className="dv-task-label">{task.label}</p>
                      <p className="dv-task-meta">
                        {task.done ? "Done" : "Todo"}
                        {"optional" in task && task.optional
                          ? " · optional"
                          : ""}
                      </p>
                    </div>
                  </div>
                  <div className="dv-task-actions">
                    <DvNavButton className="dv-linkish" to={task.href}>
                      Open
                    </DvNavButton>
                    {!task.done && (
                      <Form method="post">
                        <input type="hidden" name="key" value={task.key} />
                        <button className="dv-linkish" type="submit">
                          Mark done
                        </button>
                      </Form>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <aside className="dv-panel">
            <h2 className="dv-panel-title">What happens next</h2>
            <ol className="dv-aside-list">
              <li>
                <span className="dv-step">1</span>
                <span>Add files to any product</span>
              </li>
              <li>
                <span className="dv-step">2</span>
                <span>Choose a DigiVault plan</span>
              </li>
              <li>
                <span className="dv-step">3</span>
                <span>Place a test order</span>
              </li>
              <li>
                <span className="dv-step">4</span>
                <span>Go live on thank you & order status</span>
              </li>
            </ol>
          </aside>
        </div>

        <section className="dv-panel">
          <div className="dv-section-head">
            <h2>Last 30 days</h2>
            <DvNavButton className="dv-linkish" to="/app/reports">
              Open full reports
            </DvNavButton>
          </div>
          <div className="dv-metrics">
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
            <div className="dv-metric">
              <p className="dv-metric-value">{reports.totalDigitalSales}</p>
              <p className="dv-metric-label">Entitlements</p>
            </div>
          </div>
        </section>
      </div>
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
