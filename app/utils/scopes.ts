/** Must stay in sync with shopify.app.toml [access_scopes] and .env.example SCOPES. */
export const REQUIRED_SCOPES = [
  "read_products",
  "write_products",
  "read_orders",
  "write_orders",
  "write_fulfillments",
  "read_customers",
  "read_merchant_managed_fulfillment_orders",
  "write_merchant_managed_fulfillment_orders",
  "write_app_proxy",
] as const;

export const REQUIRED_SCOPES_STRING = REQUIRED_SCOPES.join(",");

const PRODUCT_SCOPES = ["read_products", "write_products"] as const;

export function resolveConfiguredScopes(envScopes?: string): string[] {
  const fromEnv = envScopes
    ?.split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (fromEnv?.length) return fromEnv;
  return [...REQUIRED_SCOPES];
}

export function parseGrantedScopes(scope: string | null | undefined): string[] {
  if (!scope) return [];
  return scope
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function hasProductAccess(grantedScopes: string[]): boolean {
  return PRODUCT_SCOPES.some((s) => grantedScopes.includes(s));
}

export function describeProductScopeGap(
  sessionScope: string | null | undefined,
): string {
  const granted = parseGrantedScopes(sessionScope);
  if (hasProductAccess(granted)) {
    return `Token scopes include product access (${granted.join(", ") || "none listed"}). If access is still denied, confirm Railway SHOPIFY_API_KEY / SHOPIFY_API_SECRET match this DigiVault app, then uninstall and reinstall.`;
  }
  const grantedLabel = granted.length ? granted.join(", ") : "(none)";
  return `Granted scopes on this install: ${grantedLabel}. Missing read_products/write_products — uninstall DigiVault and reinstall so product permissions are granted. Also confirm Railway SCOPES includes product scopes and matches this app's API key/secret.`;
}
