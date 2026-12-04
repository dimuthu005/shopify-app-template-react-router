import type { HeadersFunction, LoaderFunctionArgs } from "react-router";
import { useLoaderData } from "react-router";
import { authenticate } from "../shopify.server";
import { boundary } from "@shopify/shopify-app-react-router/server";
import prisma from "../db.server";
import { productIdToParam } from "../utils/shopify-id";
import { DvNavButton } from "../components/DvLink";
import {
  formatShopifyLoaderError,
  rethrowAuthResponse,
} from "../utils/shopify-errors";

type ProductsLoaderResult = {
  products: Array<{
    id: string;
    title: string;
    status: string;
    fileCount: number;
  }>;
  error: string | null;
  scopeHint: string | null;
  grantedScope: string | null;
};

export const loader = async ({
  request,
}: LoaderFunctionArgs): Promise<ProductsLoaderResult> => {
  const { admin, session } = await authenticate.admin(request);

  try {
    const response = await admin.graphql(
      `#graphql
        query DigiVaultProducts {
          products(first: 50, sortKey: UPDATED_AT, reverse: true) {
            nodes {
              id
              title
              status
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
      const formatted = formatShopifyLoaderError(
        new Error(
          message ||
            "Shopify rejected the products query. Reinstall DigiVault and approve product scopes.",
        ),
        session.scope,
      );
      return {
        products: [],
        error: formatted.message,
        scopeHint: formatted.scopeHint,
        grantedScope: session.scope ?? null,
      };
    }

    const products =
      (json.data?.products?.nodes as Array<{
        id: string;
        title: string;
        status: string;
      }>) || [];

    const files = await prisma.productFile.findMany({
      where: { shop: session.shop },
      select: { productId: true },
    });
    const countMap: Record<string, number> = {};
    for (const file of files) {
      countMap[file.productId] = (countMap[file.productId] || 0) + 1;
    }

    return {
      products: products.map((p) => ({
        ...p,
        fileCount: countMap[p.id] || 0,
      })),
      error: null,
      scopeHint: null,
      grantedScope: session.scope ?? null,
    };
  } catch (err) {
    // Let Shopify bounce/reauth Responses through; swallowing them shows
    // "Unknown products page error" and blocks token recovery after reinstall.
    rethrowAuthResponse(err);
    console.error("[DigiVault] products loader", err);
    const formatted = formatShopifyLoaderError(err, session.scope);
    return {
      products: [],
      error: formatted.message,
      scopeHint: formatted.scopeHint,
      grantedScope: session.scope ?? null,
    };
  }
};

export default function ProductsPage() {
  const { products, error, scopeHint, grantedScope } =
    useLoaderData<typeof loader>();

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

        {error ? (
          <section className="dv-panel">
            <h2 className="dv-panel-title">Could not load products</h2>
            <p className="dv-panel-sub">{error}</p>
            <p className="dv-page-intro">
              {scopeHint ||
                "If this mentions access or scope, uninstall DigiVault from the store and reinstall so product permissions are granted. Also confirm Railway has the same SHOPIFY_API_KEY / SHOPIFY_API_SECRET as this DigiVault app, and SCOPES includes read_products/write_products."}
            </p>
            {grantedScope ? (
              <p className="dv-page-intro">
                Current install scopes: <code>{grantedScope}</code>
              </p>
            ) : null}
          </section>
        ) : null}

        <section className="dv-panel">
          <h2 className="dv-panel-title">Attach files to products</h2>
          <p className="dv-panel-sub">
            Select a product to open digital settings.
          </p>
          <div className="dv-stack">
            {!error && products.length === 0 && (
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
