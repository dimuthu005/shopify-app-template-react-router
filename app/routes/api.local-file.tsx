import type { LoaderFunctionArgs } from "react-router";
import { getMemoryFile } from "../services/r2.server";
import { isProduction } from "../utils/env.server";

/** Dev-only local disk serve. Disabled in production (R2 required). */
export const loader = async ({ request }: LoaderFunctionArgs) => {
  if (isProduction()) {
    throw new Response("Not found", { status: 404 });
  }

  const url = new URL(request.url);
  const key = url.searchParams.get("key");
  const name = url.searchParams.get("name") || "download";
  const inline = url.searchParams.get("inline") === "1";
  if (!key) throw new Response("Missing key", { status: 400 });

  const file = await getMemoryFile(key);
  if (!file) throw new Response("Not found", { status: 404 });

  return new Response(Buffer.from(file.body), {
    headers: {
      "Content-Type": file.contentType,
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename="${name}"`,
      "Cache-Control": "private, max-age=60",
    },
  });
};
