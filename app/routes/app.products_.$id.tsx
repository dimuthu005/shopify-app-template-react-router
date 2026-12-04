import type {
  ActionFunctionArgs,
  HeadersFunction,
  LoaderFunctionArgs,
} from "react-router";
import { Form, useLoaderData, useNavigation } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { authenticate } from "../shopify.server";
import prisma from "../db.server";
import { DvNavButton } from "../components/DvLink";
import {
  assertStorageAllows,
  planAllows,
} from "../services/billing.server";
import { importKeys, listPools } from "../services/licenses.server";
import {
  buildObjectKey,
  deleteWithFallback,
  uploadWithFallback,
} from "../services/r2.server";
import { getShopSettings, updateShopSettings } from "../services/shop.server";
import { productParamToGid } from "../utils/shopify-id";

export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const productId = productParamToGid(params.id || "");

  const response = await admin.graphql(
    `#graphql
      query DigiVaultProduct($id: ID!) {
        product(id: $id) {
          id
          title
          status
          variants(first: 50) {
            nodes { id title }
          }
        }
      }`,
    { variables: { id: productId } },
  );
  const json = await response.json();
  const product = json.data?.product;
  if (!product) {
    throw new Response("Product not found", { status: 404 });
  }

  const files = await prisma.productFile.findMany({
    where: { shop: session.shop, productId },
    orderBy: { sortOrder: "asc" },
  });
  const pools = await listPools(session.shop, productId);
  const settings = await getShopSettings(session.shop);
  const canLicenses = planAllows(settings.plan, "licenses");
  const canStamp = planAllows(settings.plan, "pdf_stamp");

  return { product, files, pools, settings, productId, canLicenses, canStamp };
};

export const action = async ({ request, params }: ActionFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const productId = productParamToGid(params.id || "");
  const form = await request.formData();
  const intent = String(form.get("intent") || "");
  const settings = await getShopSettings(session.shop);

  if (intent === "upload") {
    if (!planAllows(settings.plan, "upload")) {
      return { error: "Uploads are not available on your plan." };
    }
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) {
      return { error: "Choose a file to upload" };
    }
    const storage = await assertStorageAllows(
      session.shop,
      settings.plan,
      file.size,
    );
    if (!storage.ok) return { error: storage.error };

    if (form.get("stampPdf") === "on" && !planAllows(settings.plan, "pdf_stamp")) {
      return { error: "PDF stamping requires Pro or Unlimited." };
    }
    if (form.get("streamOnly") === "on" && !planAllows(settings.plan, "streaming")) {
      return { error: "Streaming-focused delivery requires Unlimited." };
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const key = buildObjectKey(session.shop, productId, file.name);
    await uploadWithFallback({
      key,
      body: bytes,
      contentType: file.type || "application/octet-stream",
    });

    const count = await prisma.productFile.count({
      where: { shop: session.shop, productId },
    });

    await prisma.productFile.create({
      data: {
        shop: session.shop,
        productId,
        productTitle: String(form.get("productTitle") || ""),
        fileName: file.name,
        mimeType: file.type || "application/octet-stream",
        sizeBytes: file.size,
        r2Key: key,
        sortOrder: count,
        stampPdf: form.get("stampPdf") === "on",
        hideDownload: form.get("hideDownload") === "on",
        streamOnly: form.get("streamOnly") === "on",
        allowOnlineRead: form.get("allowOnlineRead") !== "off",
      },
    });

    return { ok: true };
  }

  if (intent === "delete-file") {
    const fileId = String(form.get("fileId") || "");
    const existing = await prisma.productFile.findFirst({
      where: { id: fileId, shop: session.shop },
    });
    if (existing) {
      await deleteWithFallback(existing.r2Key);
      await prisma.productFile.delete({ where: { id: existing.id } });
    }
    return { ok: true };
  }

  if (intent === "update-file") {
    if (form.get("stampPdf") === "on" && !planAllows(settings.plan, "pdf_stamp")) {
      return { error: "PDF stamping requires Pro or Unlimited." };
    }
    if (form.get("streamOnly") === "on" && !planAllows(settings.plan, "streaming")) {
      return { error: "Streaming-focused delivery requires Unlimited." };
    }
    const fileId = String(form.get("fileId") || "");
    await prisma.productFile.updateMany({
      where: { id: fileId, shop: session.shop },
      data: {
        stampPdf: form.get("stampPdf") === "on",
        hideDownload: form.get("hideDownload") === "on",
        streamOnly: form.get("streamOnly") === "on",
        allowOnlineRead: form.get("allowOnlineRead") === "on",
        stampTilt: Number(form.get("stampTilt") || 10),
        pdfPassword: null,
      },
    });
    return { ok: true };
  }

  if (intent === "import-keys") {
    if (!planAllows(settings.plan, "licenses")) {
      return { error: "License keys require Pro or Unlimited." };
    }
    const raw = String(form.get("keys") || "");
    const keys = raw
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    await importKeys(session.shop, productId, keys);
    return { ok: true, imported: keys.length };
  }

  if (intent === "toggle-send-email") {
    await updateShopSettings(session.shop, {
      sendEmailAfterPayment: form.get("sendEmailAfterPayment") === "on",
    });
    return { ok: true };
  }

  return { ok: false };
};

function formatBytes(size: number) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}

export default function ProductDigitalSettings() {
  const { product, files, pools, settings, canLicenses, canStamp } =
    useLoaderData<typeof loader>();
  const navigation = useNavigation();
  const busy = navigation.state !== "idle";
  const availableKeys =
    pools[0]?.keys.filter((k: { status: string }) => k.status === "available")
      .length || 0;

  return (
    <s-page heading="Digital settings">
      <div className="dv-shell dv-stack-lg">
        <section className="dv-hero">
          <p className="dv-brand">DigiVault</p>
          <p className="dv-hero-copy">
            Digital settings for <strong>{product.title}</strong> — upload
            private files, stock license keys, and choose delivery.
          </p>
          <div className="dv-cta-row">
            <DvNavButton className="dv-btn dv-btn-ghost" to="/app/products">
              Back to products
            </DvNavButton>
          </div>
        </section>

        <section className="dv-panel">
          <h2 className="dv-panel-title">Private files</h2>
          <p className="dv-panel-sub">
            Upload any file type. Buyers get access after payment via email and
            the DigiVault portal.
          </p>
          <Form
            method="post"
            encType="multipart/form-data"
            className="dv-form"
          >
            <input type="hidden" name="intent" value="upload" />
            <input type="hidden" name="productTitle" value={product.title} />
            <label className="dv-field">
              File
              <input type="file" name="file" required />
            </label>
            {canStamp ? (
              <label className="dv-check">
                <input type="checkbox" name="stampPdf" />
                Stamp PDF with buyer email / order
              </label>
            ) : null}
            <label className="dv-check">
              <input type="checkbox" name="streamOnly" />
              Video/audio streaming preferred
            </label>
            <label className="dv-check">
              <input type="checkbox" name="hideDownload" />
              Hide download button
            </label>
            <button
              type="submit"
              className="dv-btn dv-btn-primary"
              disabled={busy}
            >
              {busy ? "Uploading…" : "Upload file"}
            </button>
          </Form>

          <div className="dv-stack" style={{ marginTop: "1rem" }}>
            {files.map(
              (file: {
                id: string;
                fileName: string;
                mimeType: string;
                sizeBytes: number;
                stampPdf: boolean;
                hideDownload: boolean;
                streamOnly: boolean;
                allowOnlineRead: boolean;
                stampTilt: number;
              }) => (
                <div
                  className="dv-soft-row"
                  key={file.id}
                  style={{ flexDirection: "column", alignItems: "stretch" }}
                >
                  <p className="dv-product-title">
                    {file.fileName} · {file.mimeType} ·{" "}
                    {formatBytes(file.sizeBytes)}
                  </p>
                  <Form method="post" className="dv-form">
                    <input type="hidden" name="intent" value="update-file" />
                    <input type="hidden" name="fileId" value={file.id} />
                    {canStamp ? (
                      <>
                        <label className="dv-check">
                          <input
                            type="checkbox"
                            name="stampPdf"
                            defaultChecked={file.stampPdf}
                          />
                          PDF stamp
                        </label>
                        <label className="dv-field">
                          Stamp tilt
                          <input
                            type="number"
                            name="stampTilt"
                            defaultValue={file.stampTilt}
                            min={0}
                            max={45}
                          />
                        </label>
                      </>
                    ) : null}
                    <label className="dv-check">
                      <input
                        type="checkbox"
                        name="allowOnlineRead"
                        defaultChecked={file.allowOnlineRead}
                      />
                      Online reading / playing
                    </label>
                    <label className="dv-check">
                      <input
                        type="checkbox"
                        name="hideDownload"
                        defaultChecked={file.hideDownload}
                      />
                      Hide download button
                    </label>
                    <label className="dv-check">
                      <input
                        type="checkbox"
                        name="streamOnly"
                        defaultChecked={file.streamOnly}
                      />
                      Stream / view focused
                    </label>
                    <button type="submit" className="dv-btn dv-btn-ghost">
                      Save file settings
                    </button>
                  </Form>
                  <Form method="post">
                    <input type="hidden" name="intent" value="delete-file" />
                    <input type="hidden" name="fileId" value={file.id} />
                    <button type="submit" className="dv-linkish">
                      Delete file
                    </button>
                  </Form>
                </div>
              ),
            )}
          </div>
        </section>

        <section className="dv-panel">
          <h2 className="dv-panel-title">License keys</h2>
          {canLicenses ? (
            <>
              <p className="dv-panel-sub">
                {availableKeys} keys in stock — auto-assigned per order.
              </p>
              <Form method="post" className="dv-form">
                <input type="hidden" name="intent" value="import-keys" />
                <label className="dv-field">
                  Keys
                  <textarea
                    name="keys"
                    rows={6}
                    placeholder="One license key per line"
                  />
                </label>
                <button type="submit" className="dv-btn dv-btn-primary">
                  Import keys
                </button>
              </Form>
              <div className="dv-stack" style={{ marginTop: "0.85rem" }}>
                {(pools[0]?.keys || []).slice(0, 8).map(
                  (key: { id: string; keyValue: string; status: string }) => (
                    <div className="dv-soft-row" key={key.id}>
                      <p className="dv-product-meta" style={{ margin: 0 }}>
                        {key.keyValue} — {key.status}
                      </p>
                    </div>
                  ),
                )}
              </div>
            </>
          ) : (
            <p className="dv-panel-sub">
              License keys are available on Pro and Unlimited. Upgrade under
              Billing.
            </p>
          )}
        </section>

        <section className="dv-panel">
          <h2 className="dv-panel-title">Automatic email</h2>
          <Form method="post" className="dv-form">
            <input type="hidden" name="intent" value="toggle-send-email" />
            <label className="dv-check">
              <input
                type="checkbox"
                name="sendEmailAfterPayment"
                defaultChecked={settings.sendEmailAfterPayment}
              />
              Send files after payment
            </label>
            <p className="dv-page-intro">
              Files and license keys go out with your branded email, plus a
              download portal link.
            </p>
            <button type="submit" className="dv-btn dv-btn-primary">
              Save delivery setting
            </button>
          </Form>
        </section>
      </div>
    </s-page>
  );
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
