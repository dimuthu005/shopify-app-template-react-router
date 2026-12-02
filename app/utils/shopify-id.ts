/** Convert a Shopify Product GID or numeric id into a stable URL param. */
export function productIdToParam(id: string) {
  const match = id.match(/gid:\/\/shopify\/Product\/(\d+)/i);
  if (match) return match[1];
  if (/^\d+$/.test(id)) return id;
  // Fallback for unexpected shapes — avoid raw "/" in paths.
  return encodeURIComponent(id);
}

/** Convert a route param back into a Shopify Product GID for Admin API/DB. */
export function productParamToGid(param: string) {
  const decoded = decodeURIComponent(param);
  if (decoded.startsWith("gid://")) return decoded;
  if (/^\d+$/.test(decoded)) return `gid://shopify/Product/${decoded}`;
  return decoded;
}
