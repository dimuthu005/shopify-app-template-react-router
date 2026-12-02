declare const shopify: {
  orderConfirmation?: { value?: { order?: { id?: string }; number?: string } };
  order?: { value?: { id?: string } };
  shop?: { myshopifyDomain?: string };
  settings?: { value?: Record<string, unknown> };
  sessionToken: { get: () => Promise<string> };
};
