# Contributing

How to make changes to this site safely. **Read `AGENTS.md` / `CLAUDE.md` first** for how the project is laid out.

## The workflow — always use a branch + PR

Do **not** commit straight to `main`. `main` is production: pushing to it deploys to the live site immediately.

1. Create a **branch** off `main` for your change (e.g. `fix-card-button`, `update-hwid-price`).
2. Make your edits on that branch and push it.
3. Open a **Pull Request** into `main`.
4. Vercel automatically builds a **preview URL** on the PR — open it and test the change there.
5. The repo owner reviews the PR and **merges it**. Only after merge does it go live.

> If you're using an AI agent (Codex, Claude, etc.), tell it: *"push to a branch and open a PR, don't commit to main."*

## Rules — do not break these

- **Never put secrets in the repo.** All API keys and tokens (Stripe, NOWPayments, KeyAuth, Resend, webhook signing secrets) live in **Vercel environment variables**, not in code. Don't hardcode them, don't paste real values into files or into a chat with an AI.
- **Don't merge your own PR.** The owner reviews and merges.
- **Payment / checkout changes:** test in Stripe/NOWPayments **test mode** first, never against live keys.
- Any Stripe or NOWPayments callback/webhook/success URL must use the **`www.`** host (the apex domain redirects and those services don't follow redirects).
- Product prices and the catalog live in `api/_lib.js`.

## Before opening a PR

- If you changed a serverless function, syntax-check it: `node --check api/<file>.js`.
- Keep the change small and focused — one thing per PR is easier to review.
- Write a short PR description saying what changed and why.
