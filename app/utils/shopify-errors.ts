import { describeProductScopeGap } from "./scopes";

/** Shopify admin client may throw Response (e.g. 401) instead of Error. */
export function rethrowAuthResponse(err: unknown): void {
  if (err instanceof Response) throw err;
}

export function formatShopifyLoaderError(
  err: unknown,
  sessionScope?: string | null,
): { message: string; scopeHint: string | null } {
  if (err instanceof Response) {
    return {
      message: `Shopify Admin API HTTP ${err.status}`,
      scopeHint: null,
    };
  }

  const message = extractErrorMessage(err);
  const accessRelated = /access denied|scope|unauthorized|401|403/i.test(
    message,
  );

  return {
    message: message || "Unknown products page error",
    scopeHint: accessRelated ? describeProductScopeGap(sessionScope) : null,
  };
}

function extractErrorMessage(err: unknown): string {
  if (err instanceof Error) {
    const withBody = err as Error & {
      body?: { errors?: Array<{ message?: string }> | Record<string, unknown> };
      response?: { errors?: Array<{ message?: string }> };
    };

    const graphErrors = withBody.body?.errors;
    if (Array.isArray(graphErrors) && graphErrors.length) {
      const joined = graphErrors
        .map((e) => e.message)
        .filter(Boolean)
        .join("; ");
      if (joined) return joined;
    }

    return err.message;
  }

  if (typeof err === "string") return err;
  if (err && typeof err === "object" && "message" in err) {
    const msg = (err as { message?: unknown }).message;
    if (typeof msg === "string") return msg;
  }

  try {
    return JSON.stringify(err);
  } catch {
    return "Unknown products page error";
  }
}
