import type { HeadersFunction, LoaderFunctionArgs } from "react-router";
import { Outlet, useLoaderData, useRouteError } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { AppProvider } from "@shopify/shopify-app-react-router/react";

import { authenticate } from "../shopify.server";
import { ensureShopSettings } from "../services/shop.server";
import "../styles/digivault.css";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  await ensureShopSettings(session.shop);

  return { apiKey: process.env.SHOPIFY_API_KEY || "" };
};

export default function App() {
  const { apiKey } = useLoaderData<typeof loader>();

  return (
    <AppProvider apiKey={apiKey}>
      <s-app-nav>
        {/* rel="home" makes DigiVault app-name clicks open /app instead of public / */}
        {/* @ts-expect-error Polaris web component accepts rel="home" for App Bridge */}
        <s-link href="/app" rel="home">
          Home
        </s-link>
        <s-link href="/app/products">Products</s-link>
        <s-link href="/app/customization">Customization</s-link>
        <s-link href="/app/emails">Emails</s-link>
        <s-link href="/app/reports">Reports</s-link>
        <s-link href="/app/migration">Migration</s-link>
        <s-link href="/app/billing">Billing</s-link>
      </s-app-nav>
      <Outlet />
    </AppProvider>
  );
}

export function ErrorBoundary() {
  const error = useRouteError();

  // Auth bounce Responses may be empty or contain App Bridge HTML in `data`.
  // Only replace Shopify's "Handling response" fallback for real thrown Errors.
  const data =
    error && typeof error === "object" && "data" in error
      ? (error as { data?: unknown }).data
      : undefined;
  const underlying =
    error &&
    typeof error === "object" &&
    "error" in error &&
    (error as { error?: unknown }).error instanceof Error
      ? ((error as { error: Error }).error as Error)
      : error instanceof Error
        ? error
        : null;

  if (underlying && (data === undefined || data === "")) {
    console.error("[DigiVault]", underlying);
    return (
      <div style={{ padding: 24, fontFamily: "sans-serif" }}>
        <h2>Something went wrong</h2>
        <p>Please refresh or reopen DigiVault from Shopify admin.</p>
        <p style={{ marginTop: 12, color: "#64748b", fontSize: 14 }}>
          {underlying.message}
        </p>
      </div>
    );
  }

  return boundary.error(error);
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
