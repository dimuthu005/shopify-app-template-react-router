import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { Form, useLoaderData } from "react-router";
import prisma from "../db.server";
import { getPortalByToken } from "../services/portal.server";
import { buildObjectKey, uploadWithFallback } from "../services/r2.server";

export const loader = async ({ params }: LoaderFunctionArgs) => {
  const token = params.token || "";
  const entitlement = await getPortalByToken(token);
  if (!entitlement || entitlement.status !== "active") {
    throw new Response("This download link is invalid or has been revoked.", {
      status: 404,
    });
  }

  const buyerUploads = await prisma.buyerUpload.findMany({
    where: { entitlementId: entitlement.id },
    orderBy: { createdAt: "desc" },
  });

  return {
    token,
    entitlement: {
      orderName: entitlement.orderName,
      orderNumber: entitlement.orderNumber,
      customerEmail: entitlement.customerEmail,
      licenseKeyValue: entitlement.licenseKeyValue,
      buttonLabel: entitlement.shopSettings.portalButtonLabel,
      allowBuyerUploads: entitlement.shopSettings.allowBuyerUploads,
      files: entitlement.files.map((f) => ({
        id: f.id,
        fileName: f.productFile.fileName,
        mimeType: f.productFile.mimeType,
        sizeBytes: f.productFile.sizeBytes,
        hideDownload: f.productFile.hideDownload,
        streamOnly: f.productFile.streamOnly,
        allowOnlineRead: f.productFile.allowOnlineRead,
        downloadCount: f.downloadCount,
        viewCount: f.viewCount,
        streamCount: f.streamCount,
      })),
      buyerUploads: buyerUploads.map((u) => ({
        id: u.id,
        fileName: u.fileName,
        mimeType: u.mimeType,
        sizeBytes: u.sizeBytes,
      })),
    },
  };
};

export const action = async ({ request, params }: ActionFunctionArgs) => {
  const token = params.token || "";
  const entitlement = await getPortalByToken(token);
  if (!entitlement || entitlement.status !== "active") {
    throw new Response("Invalid access", { status: 404 });
  }
  if (!entitlement.shopSettings.allowBuyerUploads) {
    throw new Response("Buyer uploads disabled", { status: 403 });
  }

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Choose a file" };
  }
  const maxBytes = 25 * 1024 * 1024;
  if (file.size > maxBytes) {
    return { error: "File too large (max 25 MB)" };
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const key = buildObjectKey(
    entitlement.shop,
    `buyer/${entitlement.id}`,
    file.name,
  );
  await uploadWithFallback({
    key,
    body: bytes,
    contentType: file.type || "application/octet-stream",
  });

  await prisma.buyerUpload.create({
    data: {
      shop: entitlement.shop,
      entitlementId: entitlement.id,
      fileName: file.name,
      mimeType: file.type || "application/octet-stream",
      sizeBytes: file.size,
      r2Key: key,
    },
  });

  await prisma.deliveryEvent.create({
    data: {
      shop: entitlement.shop,
      entitlementId: entitlement.id,
      orderId: entitlement.orderId,
      type: "buyer_upload",
      metaJson: JSON.stringify({ fileName: file.name, size: file.size }),
    },
  });

  return { ok: true };
};

function formatBytes(size: number) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}

function isMedia(mime: string, name: string) {
  return (
    mime.startsWith("video/") ||
    mime.startsWith("audio/") ||
    /\.(mp4|webm|mp3|wav|m4a)$/i.test(name)
  );
}

function isPdf(mime: string, name: string) {
  return mime === "application/pdf" || /\.pdf$/i.test(name);
}

function isEpub(mime: string, name: string) {
  return (
    mime === "application/epub+zip" ||
    /\.(epub|mobi|kf8|fb2|cbz)$/i.test(name)
  );
}

export default function PortalPage() {
  const { token, entitlement } = useLoaderData<typeof loader>();

  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>DigiVault — Your content</title>
        <style>{`
          :root { color-scheme: light; }
          body { margin:0; font-family: ui-sans-serif, system-ui, sans-serif; background:
            linear-gradient(180deg, #ecfeff 0%, #f8fafc 40%, #ffffff 100%); color:#0f172a; }
          .wrap { max-width: 960px; margin: 0 auto; padding: 32px 20px 64px; }
          .card { background:#fff; border:1px solid #e2e8f0; border-radius:16px; padding:20px; margin-bottom:16px; box-shadow: 0 10px 30px rgba(15,118,110,.06); }
          .grid { display:grid; grid-template-columns: 1.1fr .9fr; gap:16px; }
          @media (max-width: 800px) { .grid { grid-template-columns: 1fr; } }
          h1 { font-size: 28px; margin: 0 0 8px; }
          .muted { color:#64748b; }
          .btn { display:inline-block; background:#0f766e; color:#fff; text-decoration:none; padding:10px 14px; border-radius:10px; font-weight:600; margin-right:8px; border:0; cursor:pointer; }
          .btn.secondary { background:#fff; color:#0f766e; border:1px solid #0f766e; }
          .key { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; background:#f1f5f9; padding:8px 10px; border-radius:8px; display:inline-block; }
          video, audio, iframe { width:100%; border:0; border-radius:12px; background:#0f172a; min-height: 220px; }
        `}</style>
      </head>
      <body>
        <div className="wrap">
          <h1>Your content is ready</h1>
          <p className="muted">
            Order {entitlement.orderName || entitlement.orderNumber || ""} ·{" "}
            {entitlement.customerEmail || "Customer"}
          </p>

          <div className="grid">
            <div className="card">
              <h2>Download</h2>
              {entitlement.licenseKeyValue && (
                <p>
                  License key:{" "}
                  <span className="key">{entitlement.licenseKeyValue}</span>
                </p>
              )}
              {entitlement.files.map((file) => (
                <div key={file.id} style={{ marginBottom: 16 }}>
                  <strong>{file.fileName}</strong>
                  <div className="muted">
                    {file.mimeType} · {formatBytes(file.sizeBytes)} · Downloads:{" "}
                    {file.downloadCount} · Views: {file.viewCount}
                  </div>
                  <div style={{ marginTop: 8 }}>
                    {!file.hideDownload && !file.streamOnly && (
                      <a
                        className="btn"
                        href={`/api/access/${token}/${file.id}?mode=download`}
                      >
                        Download
                      </a>
                    )}
                    {file.allowOnlineRead && (
                      <a
                        className="btn secondary"
                        href={`/api/access/${token}/${file.id}?mode=${isMedia(file.mimeType, file.fileName) ? "stream" : "view"}`}
                      >
                        {isMedia(file.mimeType, file.fileName)
                          ? "View / Play"
                          : isPdf(file.mimeType, file.fileName)
                            ? "Read online"
                            : isEpub(file.mimeType, file.fileName)
                              ? "Read e-book"
                              : "View"}
                      </a>
                    )}
                  </div>
                </div>
              ))}
              {entitlement.files.some((f) => !f.hideDownload && !f.streamOnly) && (
                <a className="btn" href={`/api/access/${token}/all?mode=download`}>
                  Download all
                </a>
              )}

              {entitlement.allowBuyerUploads && (
                <div style={{ marginTop: 24 }}>
                  <h3>Upload your file for this order</h3>
                  <p className="muted">
                    Share artwork or personalization files with the merchant.
                  </p>
                  <Form method="post" encType="multipart/form-data">
                    <input type="file" name="file" required />
                    <button className="btn" type="submit" style={{ marginTop: 8 }}>
                      Upload
                    </button>
                  </Form>
                  {entitlement.buyerUploads.length > 0 && (
                    <ul>
                      {entitlement.buyerUploads.map((u) => (
                        <li key={u.id}>
                          {u.fileName} · {formatBytes(u.sizeBytes)}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            <div className="card">
              <h2>Play / Read</h2>
              <p className="muted">
                Open files in DigiVault — video, audio, PDF, and e-books on your
                storefront experience.
              </p>
              {entitlement.files
                .filter((f) => f.allowOnlineRead)
                .slice(0, 3)
                .map((file) => (
                  <div key={`viewer-${file.id}`} style={{ marginBottom: 16 }}>
                    <strong>{file.fileName}</strong>
                    {isMedia(file.mimeType, file.fileName) ? (
                      file.mimeType.startsWith("audio/") ||
                      /\.(mp3|wav|m4a)$/i.test(file.fileName) ? (
                        <audio
                          controls
                          src={`/api/access/${token}/${file.id}?mode=stream&inline=1`}
                        />
                      ) : (
                        <video
                          controls
                          src={`/api/access/${token}/${file.id}?mode=stream&inline=1`}
                        />
                      )
                    ) : isPdf(file.mimeType, file.fileName) ? (
                      <iframe
                        title={file.fileName}
                        src={`/api/access/${token}/${file.id}?mode=view&inline=1`}
                      />
                    ) : isEpub(file.mimeType, file.fileName) ? (
                      <div>
                        <p className="muted">
                          E-book online access — open with Read e-book to stream
                          from DigiVault (EPUB/MOBI/KF8/FB2/CBZ).
                        </p>
                        <a
                          className="btn secondary"
                          href={`/api/access/${token}/${file.id}?mode=view`}
                        >
                          Open e-book
                        </a>
                      </div>
                    ) : (
                      <p className="muted">Use View to open this file type.</p>
                    )}
                  </div>
                ))}
            </div>
          </div>
        </div>
      </body>
    </html>
  );
}
