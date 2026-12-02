export default function SupportPage() {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <title>DigiVault Support</title>
        <style>{`
          body { font-family: system-ui, sans-serif; max-width: 720px; margin: 40px auto; padding: 0 20px; color: #0f172a; line-height: 1.6; }
          h1 { font-size: 28px; }
          a { color: #0f766e; }
        `}</style>
      </head>
      <body>
        <h1>DigiVault Support</h1>
        <p>Anything digital. Delivered, protected.</p>
        <h2>Quick setup</h2>
        <ol>
          <li>Install DigiVault on your Shopify store</li>
          <li>Open <strong>Products</strong> and attach files under Digital settings</li>
          <li>Optional: import license keys and customize emails</li>
          <li>Add DigiVault blocks on Thank you / Order status / Account pages</li>
          <li>Place a test order and open Access Content</li>
        </ol>
        <h2>Need help?</h2>
        <p>
          Email{" "}
          <a href="mailto:support@digivault.app">support@digivault.app</a> with
          your shop domain and a short description of the issue.
        </p>
        <p>
          Privacy policy: <a href="/privacy">/privacy</a>
        </p>
      </body>
    </html>
  );
}
