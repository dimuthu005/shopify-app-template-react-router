import type {
  ActionFunctionArgs,
  HeadersFunction,
  LoaderFunctionArgs,
} from "react-router";
import { Form, redirect, useActionData, useLoaderData } from "react-router";
import { authenticate } from "../shopify.server";
import { boundary } from "@shopify/shopify-app-react-router/server";
import {
  activatePlanLocally,
  createSubscriptionCharge,
  PLANS,
  type PlanCode,
} from "../services/billing.server";
import { getShopSettings } from "../services/shop.server";
import prisma from "../db.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const url = new URL(request.url);
  const chargeAccepted = url.searchParams.get("charge_id");
  const planFromReturn = url.searchParams.get("plan") as PlanCode | null;
  const localDev = url.searchParams.get("local_dev") === "1";

  if (chargeAccepted && planFromReturn) {
    await activatePlanLocally(session.shop, planFromReturn, {
      shopifyChargeId: chargeAccepted,
    });
  }

  const settings = await getShopSettings(session.shop);
  const billing = await prisma.billingSubscription.findUnique({
    where: { shop: session.shop },
  });

  return {
    settings,
    billing,
    plans: PLANS,
    localDevNotice: localDev
      ? "Plan activated locally for development. Shopify Billing API requires Public distribution on this app in the Partner Dashboard before real charges work."
      : null,
  };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const form = await request.formData();
  const planCode = String(form.get("planCode") || "free") as PlanCode;

  if (planCode === "free") {
    await activatePlanLocally(session.shop, "free", { shopifyChargeId: null });
    return redirect("/app/billing");
  }

  const appUrl = process.env.SHOPIFY_APP_URL || new URL(request.url).origin;
  const returnUrl = `${appUrl}/app/billing?plan=${planCode}`;
  const charge = await createSubscriptionCharge(admin, {
    planCode,
    returnUrl,
    test: process.env.NODE_ENV !== "production",
  });

  if (charge.ok && charge.confirmationUrl) {
    return redirect(charge.confirmationUrl);
  }

  if (charge.ok && charge.free) {
    await activatePlanLocally(session.shop, planCode, { shopifyChargeId: null });
    return redirect("/app/billing");
  }

  if (!charge.ok && charge.code === "public_distribution_required") {
    if (process.env.NODE_ENV !== "production") {
      await activatePlanLocally(session.shop, planCode, {
        shopifyChargeId: `local-dev-${planCode}`,
      });
      return redirect(`/app/billing?local_dev=1&plan=${planCode}`);
    }
    return {
      ok: false as const,
      notice:
        "Shopify Billing requires Public distribution on this app. Enable it in the Partner Dashboard, then try again.",
    };
  }

  return {
    ok: false as const,
    notice: !charge.ok
      ? charge.message
      : "Could not create subscription charge",
  };
};

export default function BillingPage() {
  const { settings, plans, localDevNotice } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const notice = localDevNotice || actionData?.notice;

  return (
    <s-page heading="Billing">
      <div className="dv-shell dv-stack-lg">
        <section className="dv-hero">
          <p className="dv-brand">DigiVault</p>
          <p className="dv-hero-copy">
            Pick a plan that matches your store volume. Upgrade anytime — no
            theme edits required.
          </p>
          <div className="dv-hero-meta">
            <span className="dv-chip">
              <span className="dv-chip-dot" />
              Current plan: {settings.plan}
            </span>
          </div>
        </section>

        {notice ? (
          <div className="dv-empty">{notice}</div>
        ) : null}

        <section className="dv-panel">
          <h2 className="dv-panel-title">Choose a plan</h2>
          <p className="dv-panel-sub">
            Simple pricing for digital delivery, licenses, and portal access.
          </p>
          <div className="dv-stack">
            {plans.map((plan) => {
              const current = settings.plan === plan.code;
              return (
                <div className="dv-plan-row" key={plan.code}>
                  <div>
                    <p className="dv-product-title">
                      {plan.name}{" "}
                      {plan.price === 0 ? "— Free" : `— $${plan.price}/30 days`}
                    </p>
                    <p className="dv-product-meta">
                      {plan.features.join(" · ")}
                    </p>
                  </div>
                  <Form method="post">
                    <input type="hidden" name="planCode" value={plan.code} />
                    <button
                      type="submit"
                      className={`dv-btn ${
                        current ? "dv-btn-ghost" : "dv-btn-primary"
                      }`}
                    >
                      {current ? "Current plan" : `Select ${plan.name}`}
                    </button>
                  </Form>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
