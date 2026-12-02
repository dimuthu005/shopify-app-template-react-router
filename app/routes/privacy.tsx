export default function PrivacyPolicy() {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>DigiVault Privacy Policy</title>
        <style>{`
          body { font-family: system-ui, sans-serif; max-width: 720px; margin: 40px auto; padding: 0 20px; color: #0f172a; line-height: 1.6; }
          h1 { font-size: 28px; }
        `}</style>
      </head>
      <body>
        <h1>DigiVault Privacy Policy</h1>
        <p>
          DigiVault is a Shopify app that helps merchants deliver digital files after
          purchase. We process shop, order, customer email, and file metadata required
          to fulfill digital goods.
        </p>
        <h2>Data we store</h2>
        <ul>
          <li>Shop domain and app session tokens</li>
          <li>Product/file associations and private file objects</li>
          <li>Order entitlements, license keys, and download/view analytics</li>
          <li>Optional email branding settings and delivery logs</li>
        </ul>
        <h2>Customer data requests</h2>
        <p>
          DigiVault implements Shopify GDPR webhooks for customer data request,
          customer redact, and shop redact.
        </p>
        <h2>Contact</h2>
        <p>
          For privacy questions, contact the merchant who installed DigiVault, or the
          DigiVault developer support email configured in the App Store listing.
        </p>
      </body>
    </html>
  );
}
