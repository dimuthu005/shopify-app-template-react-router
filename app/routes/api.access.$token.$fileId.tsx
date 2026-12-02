import type { LoaderFunctionArgs } from "react-router";
import { resolveDownload } from "../services/portal.server";
import { getPortalByToken } from "../services/portal.server";

export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const url = new URL(request.url);
  const mode = (url.searchParams.get("mode") || "download") as
    | "download"
    | "view"
    | "stream";
  const inline = url.searchParams.get("inline") === "1";
  const token = params.token || "";
  const fileId = params.fileId || "";

  if (fileId === "all") {
    const entitlement = await getPortalByToken(token);
    if (!entitlement || entitlement.status !== "active") {
      throw new Response("Not found", { status: 404 });
    }
    // Redirect to first downloadable file for simplicity; zip bundling can come later
    const first = entitlement.files.find(
      (f) => !f.productFile.hideDownload && !f.productFile.streamOnly,
    );
    if (!first) throw new Response("No downloadable files", { status: 404 });
    return Response.redirect(
      `/api/access/${token}/${first.id}?mode=download`,
      302,
    );
  }

  const result = await resolveDownload({
    accessToken: token,
    entitlementFileId: fileId,
    mode,
  });

  if (result.kind === "redirect") {
    if (inline) {
      // Proxy redirect target for media tags when possible
      return Response.redirect(result.url, 302);
    }
    return Response.redirect(result.url, 302);
  }

  return new Response(Buffer.from(result.bytes), {
    headers: {
      "Content-Type": result.mimeType,
      "Content-Disposition": `${inline || mode !== "download" ? "inline" : "attachment"}; filename="${result.fileName}"`,
      "Cache-Control": "private, max-age=60",
    },
  });
};
