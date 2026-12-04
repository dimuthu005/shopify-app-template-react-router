import type { HeadersFunction, LoaderFunctionArgs } from "react-router";
import { useLoaderData } from "react-router";
import { authenticate } from "../shopify.server";
import { boundary } from "@shopify/shopify-app-react-router/server";
import prisma from "../db.server";
import { productIdToParam } from "../utils/shopify-id";
import { DvNavButton } from "../components/DvLink";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);

  const response = await admin.graphql(
    `#graphql
      query DigiVaultProducts {
        products(first: 50, sortKey: UPDATED_AT, reverse: true) {
          nodes {
            id
            title
            status
            variants(first: 1) {
              nodes {
                id
                price
              }
            }
          }
        }
      }`,
  );
  const json = await response.json();
  if (json.errors?.length) {
    const message = json.errors
      .map((e: { message?: string }) => e.message)
      .filter(Boolean)
      .join("; ");
    throw new Error(
      message ||
        "Shopify rejected the products query. Reinstall DigiVault so product scopes are granted.",
    );
  }
  const products = json.data?.products?.nodes || [];

  const fileCounts = await prisma.productFile.groupBy({
    by: ["productId"],
    where: { shop: session.shop },
    _count: { _all: true },
  });
  const countMap = Object.fromEntries(
    fileCounts.map((f) => [f.productId, f._count._all]),
  );

  return {
    products: products.map(
      (p: { id: string; title: string; status: string }) => ({
        ...p,
        fileCount: countMap[p.id] || 0,
      }),
    ),
  };
};

export default function ProductsPage() {
  const { products } = useLoaderData<typeof loader>();

  return (
    <s-page heading="Products">
      <div className="dv-shell dv-stack-lg">
        <section className="dv-hero">
          <p className="dv-brand">DigiVault</p>
          <p className="dv-hero-copy">
            Attach private files, license keys, and delivery settings to any
            product — buyers get access after payment.
          </p>
        </section>

        <section className="dv-panel">
          <h2 className="dv-panel-title">Attach files to products</h2>
          <p className="dv-panel-sub">
            Select a product to open digital settings.
          </p>
          <div className="dv-stack">
            {products.length === 0 && (
              <div className="dv-empty">
                No products found. Create a product in Shopify Admin first.
              </div>
            )}
            {products.map(
              (product: {
                id: string;
                title: string;
                status: string;
                fileCount: number;
              }) => {
                const href = `/app/products/${productIdToParam(product.id)}`;
                return (
                  <div className="dv-product-row" key={product.id}>
                    <div>
                      <p className="dv-product-title">{product.title}</p>
                      <p className="dv-product-meta">
                        {product.status} · {product.fileCount} digital file
                        {product.fileCount === 1 ? "" : "s"}
                      </p>
                    </div>
                    <DvNavButton className="dv-btn dv-btn-primary" to={href}>
                      Digital settings
                    </DvNavButton>
                  </div>
                );
              },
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
