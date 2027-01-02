# Pulse Solutions — project guide

Storefront for pulsesolutions.fyi. Static front-end + serverless payment/fulfillment backend.

## Hosting & deploy
- **Vercel**, auto-deploys from GitHub repo `khloro/pulse-solutions`.
- **Pushing to `main` deploys to production.** Prefer a branch + Pull Request so Vercel builds a preview URL to check before merging.
- DNS on Cloudflare.
- **The apex `pulsesolutions.fyi` 308-redirects to `www.pulsesolutions.fyi`.** Stripe and NOWPayments do NOT follow redirects — any callback/webhook/success URL must use the **`www.`** host.

## Layout
- Static pages in the root: `index.html` (store), `status.html`, `dashboard.html`, `checkout.js`.
- Serverless functions in `api/` (CommonJS). Files prefixed with `_` (e.g. `_lib.js`) are shared libs, **not** routes.
- `api/_lib.js` — the product `CATALOG` (ids, prices, KeyAuth levels, key prefixes). Edit prices/products here.
- `api/create-payment.js` — `POST /api/create-payment {product_id, email, payment_method}` → returns `{url}` (NOWPayments invoice for crypto, Stripe Checkout for card/paypal).
- `api/webhook.js` — payment webhooks (NOWPayments IPN + Stripe), verifies signatures, fulfills the order, emails the key.
- **Leonida Online VI keys do not come from KeyAuth.** `issuer: 'pulse'` in the catalog sends the order to the Pulse key server (`https://dl.pulsesolutions.fyi/issue`, env `PULSE_ISSUE_TOKEN`), which makes the key, ends it after the days bought and locks it to one PC.
- `checkout.js` — injects the "Buy your key" panel into the product dialog on the store page.

## Rules — do not break these
- **NEVER commit secrets.** All API keys/tokens (Stripe, NOWPayments, KeyAuth, Resend, webhook signing secrets) live in **Vercel environment variables**, not in the repo. If a value is needed, it goes in Vercel → Settings → Environment Variables, then redeploy. Don't paste secret values into code or into chat.
- A `product_id` is `${catalogPrefix}-${durationKey}` (e.g. `hwid-30day`). Duration keys: `1day,3day,7day,15day,30day,90day,1year,lifetime`.
- After changing an env var in Vercel, a **redeploy** is required for it to take effect.
- Test payment changes in **Stripe/NOWPayments test mode** before touching live.

## Quick sanity checks
- Node syntax check a function before pushing: `node --check api/create-payment.js`.
- Live store: https://www.pulsesolutions.fyi
