export function meta() {
  return [{ title: "DigiVault Privacy Policy" }];
}

const styles = {
  page: {
    fontFamily: "system-ui, sans-serif",
    maxWidth: "720px",
    margin: "40px auto",
    padding: "0 20px 64px",
    color: "#0f172a",
    lineHeight: 1.65,
  } as const,
  h1: { fontSize: "28px", marginBottom: "8px" } as const,
  muted: { color: "#475569", fontSize: "14px", marginBottom: "28px" } as const,
  h2: { fontSize: "20px", marginTop: "28px", marginBottom: "10px" } as const,
  list: { paddingLeft: "1.25rem" } as const,
  link: { color: "#0f766e" } as const,
};

export default function PrivacyPolicy() {
  return (
    <main style={styles.page}>
      <h1 style={styles.h1}>DigiVault Privacy Policy</h1>
      <p style={styles.muted}>Last updated: December 4, 2026</p>

      <p>
        DigiVault (“we”, “us”, or “the app”) is a Shopify application that helps
        merchants deliver digital products after purchase. This policy explains
        what information DigiVault collects, how it is used, where it is stored,
        how long it is retained, and how merchants and customers can exercise
        privacy rights.
      </p>
      <p>
        DigiVault is installed by Shopify merchants. When a merchant installs
        DigiVault, DigiVault processes shop, order, and limited customer data
        needed to fulfill digital downloads, license keys, and related delivery
        features. This policy is intended for merchants reviewing DigiVault and
        for individuals whose data DigiVault may process on a merchant’s behalf.
      </p>

      <h2 style={styles.h2}>1. Who this policy covers</h2>
      <ul style={styles.list}>
        <li>
          <strong>Merchants</strong> who install DigiVault on a Shopify store
        </li>
        <li>
          <strong>Store staff</strong> who authenticate into DigiVault through
          Shopify
        </li>
        <li>
          <strong>Customers / buyers</strong> of those merchants, when DigiVault
          needs buyer contact or order details to deliver digital goods
        </li>
      </ul>

      <h2 style={styles.h2}>2. Information we collect through Shopify APIs</h2>
      <p>
        Depending on the scopes granted at install and the features a merchant
        uses, DigiVault may access or receive:
      </p>
      <ul style={styles.list}>
        <li>Shop domain and basic shop identity information</li>
        <li>
          Product and variant identifiers and titles used to attach digital
          files or license keys
        </li>
        <li>
          Order identifiers, order names/numbers, line items, and fulfillment
          related data needed to grant digital access after payment
        </li>
        <li>
          Customer identifiers and customer email addresses associated with
          qualifying orders (for delivery email and portal access)
        </li>
        <li>
          App session / authentication tokens required to keep DigiVault
          connected to the shop
        </li>
        <li>
          Billing / subscription charge identifiers when a merchant upgrades
          DigiVault plans through Shopify Billing
        </li>
      </ul>
      <p>
        DigiVault does not request payment card numbers. Checkout and payment
        processing remain with Shopify and the merchant’s payment providers.
      </p>

      <h2 style={styles.h2}>3. Information merchants provide directly</h2>
      <ul style={styles.list}>
        <li>
          Digital files uploaded for products (documents, media, and other
          downloadable assets)
        </li>
        <li>License key inventories imported by the merchant</li>
        <li>
          App settings such as email sender name, reply-to address, portal
          button label, delivery preferences, and customization options
        </li>
        <li>
          Optional migration CSV / import data when using DigiVault migration
          tools
        </li>
        <li>
          Support messages merchants send to us (for example, shop domain and
          issue description)
        </li>
      </ul>

      <h2 style={styles.h2}>4. Information related to merchants’ customers</h2>
      <p>To fulfill digital purchases, DigiVault may store or process:</p>
      <ul style={styles.list}>
        <li>Customer email address and Shopify customer ID (when available)</li>
        <li>Order and entitlement records linking a buyer to digital files</li>
        <li>
          Secure portal access tokens used to open DigiVault download / viewing
          links
        </li>
        <li>
          Assigned license key values for orders that include license delivery
        </li>
        <li>
          Delivery and access analytics such as email-sent timestamps, download
          counts, view counts, and stream counts
        </li>
        <li>
          Optional buyer uploads, only when a merchant enables that feature
        </li>
      </ul>
      <p>
        DigiVault does not use customer data for advertising networks, does not
        sell personal data, and does not intentionally place third-party
        advertising cookies on buyer devices through DigiVault’s portal.
      </p>

      <h2 style={styles.h2}>5. How we use information</h2>
      <p>We use the information above only to:</p>
      <ul style={styles.list}>
        <li>Authenticate merchants and operate the DigiVault admin experience</li>
        <li>
          Attach and store digital files / license keys for products the
          merchant configures
        </li>
        <li>
          Create entitlements after paid orders and send delivery emails with
          portal links
        </li>
        <li>
          Provide buyers with secure download, streaming, online reading, or
          license-key access according to merchant settings
        </li>
        <li>
          Show merchants delivery / usage reports inside DigiVault
        </li>
        <li>
          Process Shopify Billing plan changes for DigiVault subscriptions
        </li>
        <li>
          Respond to Shopify mandatory compliance webhooks and merchant support
          requests
        </li>
        <li>Maintain security, prevent abuse, and improve reliability</li>
      </ul>
      <p>
        We do not use merchant or customer personal data for unrelated marketing
        to buyers.
      </p>

      <h2 style={styles.h2}>6. Where information is stored and processors</h2>
      <p>
        DigiVault uses infrastructure and service providers to run the app:
      </p>
      <ul style={styles.list}>
        <li>
          <strong>Application hosting</strong> (currently Railway) for the app
          servers
        </li>
        <li>
          <strong>PostgreSQL database</strong> for shop settings, sessions,
          entitlements, license data, and analytics events
        </li>
        <li>
          <strong>Cloudflare R2</strong> for private storage of uploaded digital
          files and optional buyer uploads
        </li>
        <li>
          <strong>Resend</strong> for transactional delivery emails
        </li>
        <li>
          <strong>Shopify</strong> for authentication, Admin API access, webhooks,
          and app billing
        </li>
      </ul>
      <p>
        These providers may process data in the United States or other countries
        outside a merchant’s or customer’s home country, including outside the
        European Economic Area (EEA) / United Kingdom. If you are an EEA/UK
        merchant, DigiVault processes personal data as a service provider /
        processor on your instructions for digital fulfillment features, while
        you remain the merchant / controller for your storefront customer
        relationships.
      </p>

      <h2 style={styles.h2}>7. Data retention</h2>
      <ul style={styles.list}>
        <li>
          Shop configuration, product files, license pools, entitlements, and
          delivery events are retained while DigiVault remains installed and the
          merchant continues using the feature set that created that data.
        </li>
        <li>
          When Shopify sends a <strong>customers/redact</strong> request,
          DigiVault removes or anonymizes that customer’s DigiVault entitlement
          personal data (including buyer uploads where applicable) according to
          our compliance handlers.
        </li>
        <li>
          When Shopify sends a <strong>shop/redact</strong> request after
          uninstall (per Shopify’s timing), DigiVault deletes the shop’s
          DigiVault records and associated stored files that we control.
        </li>
        <li>
          Limited operational logs may be retained temporarily for security,
          debugging, or legal obligations, then deleted or aggregated.
        </li>
      </ul>

      <h2 style={styles.h2}>8. Data sharing</h2>
      <p>We share data only as needed to operate DigiVault:</p>
      <ul style={styles.list}>
        <li>With the processors listed above to host, store, and email</li>
        <li>
          With Shopify, as required for app authentication, webhooks, and
          billing
        </li>
        <li>
          With the merchant, through DigiVault admin / reports (for their own
          store’s data)
        </li>
        <li>
          When required by law, legal process, or to protect DigiVault, merchants,
          or users from fraud or security threats
        </li>
      </ul>
      <p>We do not sell personal information.</p>

      <h2 style={styles.h2}>9. Security</h2>
      <p>
        DigiVault uses HTTPS/TLS in production, Shopify OAuth / session-based
        authentication for merchant admin access, private object storage for
        digital files, and tokenized portal links for buyer access. No method of
        transmission or storage is 100% secure; merchants should protect their
        Shopify accounts and limit staff access appropriately.
      </p>

      <h2 style={styles.h2}>10. Privacy rights and Shopify compliance webhooks</h2>
      <p>
        DigiVault implements Shopify’s mandatory compliance webhooks for App
        Store apps:
      </p>
      <ul style={styles.list}>
        <li>
          <strong>customers/data_request</strong> — DigiVault gathers a summary
          of customer-related DigiVault records so the merchant can respond to
          the customer’s request
        </li>
        <li>
          <strong>customers/redact</strong> — DigiVault deletes or anonymizes
          customer personal data DigiVault stores for that shop/customer
        </li>
        <li>
          <strong>shop/redact</strong> — DigiVault deletes shop data DigiVault
          stores after uninstall, per Shopify’s process
        </li>
      </ul>
      <p>
        Customers should normally contact the merchant / store first for privacy
        requests about a purchase. Merchants can also contact DigiVault support
        if they need help locating DigiVault-held data. We aim to complete
        legally required deletion / access cooperation within applicable
        timelines (including Shopify’s guidance to complete redaction actions
        within 30 days of the relevant webhook, unless a legal retention duty
        applies).
      </p>

      <h2 style={styles.h2}>11. Children’s data</h2>
      <p>
        DigiVault is built for Shopify merchants and order fulfillment. It is
        not directed at children, and we do not knowingly collect personal
        information from children for DigiVault marketing purposes.
      </p>

      <h2 style={styles.h2}>12. Changes to this policy</h2>
      <p>
        We may update this Privacy Policy as DigiVault features, processors, or
        legal requirements change. The “Last updated” date at the top will
        change when we do. Continued use of DigiVault after an update means the
        revised policy applies to subsequent processing.
      </p>

      <h2 style={styles.h2}>13. Contact</h2>
      <p>
        For privacy questions about DigiVault, email{" "}
        <a style={styles.link} href="mailto:support@digivault.app">
          support@digivault.app
        </a>
        . Please include your Shopify shop domain and a clear description of
        your request.
      </p>
      <p>
        Support information is also available at{" "}
        <a style={styles.link} href="/support">
          /support
        </a>
        .
      </p>
      <p style={styles.muted}>
        This page is provided to describe DigiVault’s data practices for Shopify
        App Store transparency. It is not legal advice. Merchants should review
        their own obligations under applicable privacy laws (including GDPR,
        UK GDPR, and U.S. state privacy laws) for their storefronts and
        customer relationships.
      </p>
    </main>
  );
}
