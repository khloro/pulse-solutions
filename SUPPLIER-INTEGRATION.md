# Supplier integration & website mods — brief for a contributor's AI

This is a task brief you can give to an AI assistant (ChatGPT/Codex, Claude, etc.)
working on this repo. The AI should **also read `AGENTS.md` / `CLAUDE.md`** in the
repo root first — those hold the project conventions. This file is the task on top.

---

## Part 1 — Website changes

The store is static files in the repo root:

- `index.html` — product cards, galleries, the store page
- `checkout.js` — injects the "Buy your key" panel into the product dialog
- `status.html`, `dashboard.html` — status feed and admin views

**Workflow:** make changes on a **branch + pull request**, never push straight to
`main`. Pushing to `main` deploys to production. A PR gives a Vercel preview URL to
check first.

---

## Part 2 — Pull keys from another supplier (besides KeyAuth)

### How delivery works today

1. `api/webhook.js` verifies the payment (Stripe / NOWPayments signatures).
2. It calls `fulfillOrder`, which calls `generateKey`.
3. `generateKey` currently hits the **KeyAuth** seller API using each product's
   `level` (with a Redis `stock:<productId>` list as a fallback source of keys).
4. The key is emailed to the buyer via **Resend**.

Products live in the `CATALOG` in `api/_lib.js`. A `product_id` is
`${catalogPrefix}-${durationKey}` (e.g. `wardogs-30day`).

### The goal

Make **specific products** fetch their key from a **different supplier's API**
instead of KeyAuth, while every other product keeps working exactly as it does now.

### What the AI should do

1. **Tag the product** — in `api/_lib.js`, add a per-product field to the `CATALOG`
   entry, e.g. `source: 'keyauth'` (default) vs `source: 'supplierX'`, plus any
   supplier-specific config it needs (endpoint path, product SKU on their side, etc.).

2. **Add a supplier helper** — a new file like `api/_supplierX.js` that calls the
   supplier's API, requests **one** key, and returns it as a string. Read the
   supplier's credentials from an **environment variable**
   (e.g. `process.env.SUPPLIERX_API_KEY`).

3. **Branch the delivery logic** — update `generateKey` / `fulfillOrder` so it
   checks the product's `source`:
   - `keyauth` → existing KeyAuth path (unchanged)
   - `supplierX` → call the new helper
   Email delivery (Resend) stays the same for both.

4. **Keep host rules** — any callback/webhook/success URL must use the **`www.`**
   host (the apex 308-redirects and Stripe/NOWPayments don't follow redirects).

5. **Before the PR** — run `node --check` on changed files, open a pull request, and
   state **which env var name** the owner needs to set in Vercel.

### Hard rules (do not break)

- **NEVER commit secrets.** No API keys, tokens, or signing secrets in the repo or in
  chat. All of them live in **Vercel → Environment Variables**. The owner adds the
  value; code only references `process.env.NAME`.
- Branch + PR, never direct to `main`.
- Test payment changes in **Stripe / NOWPayments test mode** before touching live.

---

## What the owner provides

- The **supplier's API docs** (endpoint, auth, how to request a key) — paste these to
  the AI so it knows how to call the API.
- The **supplier's API key** — the owner adds it in **Vercel → Environment Variables**
  (named as the PR specifies), then redeploys. The contributor never sees the value.
