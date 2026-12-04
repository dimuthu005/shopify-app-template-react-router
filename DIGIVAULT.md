# DigiVault

**Anything digital. Delivered, protected.**

Public Shopify app for digital downloads: attach files and license keys to products, auto-deliver after payment, branded portal, PDF stamping, in-browser viewers, reports, migration, and subscription billing.

## Stack

- Shopify App Template (React Router) + Polaris web components
- Prisma + **PostgreSQL** (`DATABASE_URL`)
- Cloudflare R2 for private file storage (local disk fallback in development only)
- Resend for branded delivery email
- Checkout / Customer Account UI extensions
- App Proxy portal at `/apps/digivault/portal/:token`

## Quick start

1. Create a Partner app named DigiVault and a development store.
2. Copy `.env.example` → `.env` and fill values (Postgres required).
3. Install deps and migrate:

```bash
npm install
npx prisma migrate deploy
npm run dev
```

4. In DigiVault admin:
   - Attach files under **Products → Digital settings**
   - Configure **Customization** / **Emails** / **Billing**
   - Add DigiVault blocks on Thank you / Order status / Account
   - Set extension setting **DigiVault app URL** to your app URL

5. Place a paid test order → buyer gets email + portal access.

## Production deploy checklist

1. Set `application_url` + `redirect_urls` in `shopify.app.toml` to your live host
2. Partner Dashboard: **Public distribution**, **Protected Customer Data** access
3. Production env: `DATABASE_URL`, `SHOPIFY_API_KEY`, `SHOPIFY_API_SECRET`, `SHOPIFY_APP_URL`, full `SCOPES` (same list as `.env.example` / `shopify.app.toml`, including `read_products`/`write_products`), full `R2_*`, `RESEND_API_KEY`. After changing scopes, uninstall/reinstall DigiVault on the store (or approve the update-access prompt) so the offline token is reissued.
4. `npx prisma migrate deploy`
5. `shopify app deploy` (extensions + webhooks + app proxy). If release is blocked on “Network access must be requested and approved” for DigiVault UI extensions, approve network access in the Partner / Dev Dashboard, then release the version.
6. On each store that shows “Access denied for products field”: Settings → Apps → uninstall DigiVault → reinstall and accept product permissions, then reopen DigiVault → Products.
7. Listing URLs: `/privacy`, `/support`
