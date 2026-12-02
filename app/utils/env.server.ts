import { isR2Configured } from "../services/r2.server";

/** Fail closed when shipping to production with missing secrets. */
export function assertProductionEnv() {
  if (process.env.NODE_ENV !== "production") return;

  const missing: string[] = [];
  if (!process.env.DATABASE_URL) missing.push("DATABASE_URL");
  if (!process.env.SHOPIFY_API_KEY) missing.push("SHOPIFY_API_KEY");
  if (!process.env.SHOPIFY_API_SECRET) missing.push("SHOPIFY_API_SECRET");
  if (!process.env.SHOPIFY_APP_URL) missing.push("SHOPIFY_APP_URL");
  if (!isR2Configured()) {
    missing.push(
      "R2_ACCOUNT_ID/R2_ACCESS_KEY_ID/R2_SECRET_ACCESS_KEY/R2_BUCKET",
    );
  }
  if (!process.env.RESEND_API_KEY) missing.push("RESEND_API_KEY");

  if (missing.length) {
    throw new Error(
      `DigiVault production env incomplete: missing ${missing.join(", ")}`,
    );
  }
}

export function isProduction() {
  return process.env.NODE_ENV === "production";
}
