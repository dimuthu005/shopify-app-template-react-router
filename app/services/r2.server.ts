import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

function getR2Config() {
  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET;
  const endpoint =
    process.env.R2_ENDPOINT ||
    (accountId ? `https://${accountId}.r2.cloudflarestorage.com` : undefined);

  return { accountId, accessKeyId, secretAccessKey, bucket, endpoint };
}

export function isR2Configured() {
  const { accessKeyId, secretAccessKey, bucket, endpoint } = getR2Config();
  return Boolean(accessKeyId && secretAccessKey && bucket && endpoint);
}

function getClient() {
  const { accessKeyId, secretAccessKey, endpoint } = getR2Config();
  if (!accessKeyId || !secretAccessKey || !endpoint) {
    throw new Error("R2 is not configured. Set R2_* environment variables.");
  }

  return new S3Client({
    region: "auto",
    endpoint,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });
}

export function buildObjectKey(shop: string, productId: string, fileName: string) {
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  return `shops/${shop}/${productId}/${Date.now()}-${safeName}`;
}

export async function uploadObject(params: {
  key: string;
  body: Buffer | Uint8Array;
  contentType: string;
}) {
  const { bucket } = getR2Config();
  if (!bucket) throw new Error("R2_BUCKET is not set");

  const client = getClient();
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: params.key,
      Body: params.body,
      ContentType: params.contentType,
    }),
  );

  return params.key;
}

export async function deleteObject(key: string) {
  const { bucket } = getR2Config();
  if (!bucket) throw new Error("R2_BUCKET is not set");

  const client = getClient();
  await client.send(
    new DeleteObjectCommand({
      Bucket: bucket,
      Key: key,
    }),
  );
}

export async function getSignedDownloadUrl(
  key: string,
  expiresInSeconds = 60 * 15,
  fileName?: string,
) {
  const { bucket } = getR2Config();
  if (!bucket) throw new Error("R2_BUCKET is not set");

  const client = getClient();
  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: key,
    ResponseContentDisposition: fileName
      ? `attachment; filename="${fileName.replace(/"/g, "")}"`
      : undefined,
  });

  return getSignedUrl(client, command, { expiresIn: expiresInSeconds });
}

export async function getObjectBytes(key: string): Promise<Uint8Array> {
  const { bucket } = getR2Config();
  if (!bucket) throw new Error("R2_BUCKET is not set");

  const client = getClient();
  const result = await client.send(
    new GetObjectCommand({
      Bucket: bucket,
      Key: key,
    }),
  );

  if (!result.Body) {
    throw new Error("Empty object body from R2");
  }

  return new Uint8Array(await result.Body.transformToByteArray());
}

/** Local/dev fallback when R2 is not configured — persists under .digivault-storage */
const LOCAL_ROOT = path.join(process.cwd(), ".digivault-storage");

function localPaths(key: string) {
  const safe = key.replace(/[^a-zA-Z0-9._/-]/g, "_");
  const filePath = path.join(LOCAL_ROOT, safe);
  const metaPath = `${filePath}.meta.json`;
  return { filePath, metaPath, dir: path.dirname(filePath) };
}

async function saveLocal(params: {
  key: string;
  body: Buffer | Uint8Array;
  contentType: string;
}) {
  const { filePath, metaPath, dir } = localPaths(params.key);
  await mkdir(dir, { recursive: true });
  await writeFile(filePath, params.body);
  await writeFile(
    metaPath,
    JSON.stringify({ contentType: params.contentType }, null, 2),
    "utf8",
  );
}

async function readLocal(key: string) {
  const { filePath, metaPath } = localPaths(key);
  const body = new Uint8Array(await readFile(filePath));
  const meta = JSON.parse(await readFile(metaPath, "utf8")) as {
    contentType: string;
  };
  return { body, contentType: meta.contentType || "application/octet-stream" };
}

function assertDevFallbackAllowed() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("R2 is required in production. Local file fallback is disabled.");
  }
}

export async function uploadWithFallback(params: {
  key: string;
  body: Buffer | Uint8Array;
  contentType: string;
}) {
  if (isR2Configured()) {
    return uploadObject(params);
  }

  assertDevFallbackAllowed();
  await saveLocal(params);
  return params.key;
}

export async function getBytesWithFallback(key: string) {
  if (isR2Configured()) {
    return getObjectBytes(key);
  }

  assertDevFallbackAllowed();
  const item = await readLocal(key);
  return item.body;
}

export async function signedUrlWithFallback(
  key: string,
  expiresInSeconds = 60 * 15,
  fileName?: string,
) {
  if (isR2Configured()) {
    return getSignedDownloadUrl(key, expiresInSeconds, fileName);
  }

  assertDevFallbackAllowed();
  // Local fallback: app serves via /api/local-file (dev only)
  const appUrl = process.env.SHOPIFY_APP_URL || "http://localhost:3000";
  return `${appUrl}/api/local-file?key=${encodeURIComponent(key)}&name=${encodeURIComponent(fileName || "download")}`;
}

export async function getMemoryFile(key: string) {
  try {
    return await readLocal(key);
  } catch {
    return undefined;
  }
}

export async function deleteWithFallback(key: string) {
  if (isR2Configured()) {
    return deleteObject(key);
  }
  assertDevFallbackAllowed();
  const { filePath, metaPath } = localPaths(key);
  await unlink(filePath).catch(() => undefined);
  await unlink(metaPath).catch(() => undefined);
}
