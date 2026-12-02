import type {
  ActionFunctionArgs,
  HeadersFunction,
  LoaderFunctionArgs,
} from "react-router";
import { Form, useLoaderData } from "react-router";
import { authenticate } from "../shopify.server";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { planAllows } from "../services/billing.server";
import {
  listMigrationJobs,
  runLicenseKeyImport,
  runPastOrderImport,
} from "../services/migration.server";
import { getShopSettings } from "../services/shop.server";
import { DvNavButton } from "../components/DvLink";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const settings = await getShopSettings(session.shop);
  if (!planAllows(settings.plan, "migration")) {
    return { locked: true as const, jobs: [], products: [] };
  }

  const jobs = await listMigrationJobs(session.shop);
  const response = await admin.graphql(
    `#graphql
      query DigiVaultMigrationProducts {
        products(first: 100, sortKey: TITLE) {
          nodes {
            id
            title
          }
        }
      }`,
  );
  const json = await response.json();
  const products =
    (json.data?.products?.nodes as { id: string; title: string }[]) || [];

  return { locked: false as const, jobs, products };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const settings = await getShopSettings(session.shop);
  if (!planAllows(settings.plan, "migration")) {
    return { error: "Migration tools require the Unlimited plan." };
  }

  const form = await request.formData();
  const intent = String(form.get("intent") || "keys");
  const csv = String(form.get("csv") || "");

  const response = await admin.graphql(
    `#graphql
      query DigiVaultMigrationProducts {
        products(first: 100, sortKey: TITLE) {
          nodes { id title }
        }
      }`,
  );
  const json = await response.json();
  const products =
    (json.data?.products?.nodes as { id: string; title: string }[]) || [];
  const productsByTitle = new Map(
    products.map((p) => [p.title.trim().toLowerCase(), p.id]),
  );

  if (intent === "past-orders") {
    if (!csv) return { error: "CSV required" };
    const result = await runPastOrderImport(
      session.shop,
      csv,
      productsByTitle,
    );
    return { ok: true, result };
  }

  const productId = String(form.get("productId") || "");
  if (!productId || !csv) {
    return { error: "Choose a product and paste keys" };
  }
  const result = await runLicenseKeyImport(session.shop, productId, csv);
  return { ok: true, result };
};

export default function MigrationPage() {
  const data = useLoaderData<typeof loader>();

  if (data.locked) {
    return (
      <s-page heading="Migration">
        <div className="dv-shell dv-stack-lg">
          <section className="dv-hero">
            <p className="dv-brand">DigiVault</p>
            <p className="dv-hero-copy">
              Migration imports are available on the Unlimited plan.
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

  const { jobs, products } = data;

  return (
    <s-page heading="Migration">
      <div className="dv-shell dv-stack-lg">
        <section className="dv-hero">
          <p className="dv-brand">DigiVault</p>
          <p className="dv-hero-copy">
            Import license keys and past order access — pick products by name,
            no Shopify IDs required.
          </p>
        </section>

        <section className="dv-panel">
          <h2 className="dv-panel-title">Import license keys</h2>
          <p className="dv-panel-sub">
            Choose a product, then paste one key per line.
          </p>
          <Form method="post" className="dv-form">
            <input type="hidden" name="intent" value="keys" />
            <label className="dv-field">
              Product
              <select name="productId" required defaultValue="">
                <option value="" disabled>
                  Select a product
                </option>
                {products.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="dv-field">
              Keys (one per line)
              <textarea
                name="csv"
                rows={8}
                placeholder={"KEY-001\nKEY-002\nKEY-003"}
                required
              />
            </label>
            <button type="submit" className="dv-btn dv-btn-primary">
              Import keys
            </button>
          </Form>
        </section>

        <section className="dv-panel">
          <h2 className="dv-panel-title">Past orders import</h2>
          <p className="dv-panel-sub">
            CSV header: orderId,orderName,customerEmail,productTitle,licenseKey
          </p>
          <Form method="post" className="dv-form">
            <input type="hidden" name="intent" value="past-orders" />
            <label className="dv-field">
              CSV rows
              <textarea
                name="csv"
                rows={8}
                placeholder="123456, #1001, alex@example.com, WINDWOS10, KEY-001"
                required
              />
            </label>
            <button type="submit" className="dv-btn dv-btn-primary">
              Import past orders
            </button>
          </Form>
        </section>

        <section className="dv-panel">
          <h2 className="dv-panel-title">Recent jobs</h2>
          <div className="dv-stack">
            {jobs.length === 0 && (
              <div className="dv-empty">No migration jobs yet.</div>
            )}
            {jobs.map((job) => (
              <div className="dv-soft-row" key={job.id}>
                <p className="dv-product-meta" style={{ margin: 0 }}>
                  {job.importType} · {job.status} · {job.successRows}/
                  {job.totalRows} · {new Date(job.createdAt).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
