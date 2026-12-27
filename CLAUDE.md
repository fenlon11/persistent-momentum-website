# Persistent Momentum Website — persistentmomentum.com

> **This project is part of pmOS.** Read `~/pmOS/CLAUDE.md` (master instructions) and `~/pmOS/projects/persistent-momentum/BRAND.md` (parent brand rules — governs this site's copy). Separate git repo: `fenlon11/persistent-momentum-website`, Vercel deploy on main, PR-merge workflow with short-lived typed branches (`copy/…-YYYY-MM-DD`, `fix/…`).

Next.js 15 (App Router) + React 19 + Tailwind v4 site with two jobs (set 2026-10-10, canonical: pmOS `projects/persistent-momentum/BUSINESS-PLAN.md` § Go-to-market): (1) **AI news** — news articles + evergreen guides built to win SEO/AEO, converting to a newsletter signup in the PM HubSpot portal 247620603; (2) **business and AI systems consulting** — contact form, no pricing anywhere. Persistent Workforce gets one quiet footer link only (Persistent Sales retired 2026-10-10). Also: a TCPA/A2P-compliant contact form (Supabase + Resend), and a **PIN-gated internal pmOS Command Center** at `/dashboard` reading live telemetry from the pmOS platform Supabase.

## Commands

`npm run dev` / `build` / `start` / `lint` / `test`. `build` runs `audit:theme` first (no raw hex outside the token block; block matches `tokens/*.json`). `npm run tokens` regenerates the block; `npm run tokens:sync` copies pmOS `projects/persistent-momentum/design-tokens.json` in first. Verify UI per pmOS protocol (Playwright screenshots 375×812 + 1440×900).

## Supabase: two clients, one project in production

Both clients point at the pmOS platform project `klrrjnzpkvdlfucjrasy` in production (Vercel Production env read 2026-10-11, fenlon11/pmOS#682; pmOS `config/supabase-projects.json`). There is no separate main-site project.
- **Form writes** (`contact_submissions` from `/api/contact` + `/api/consulting`, `newsletter_signups`, the page-view RPC): `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` / `SUPABASE_SERVICE_ROLE_KEY` → `lib/supabase.ts` (`supabaseAdmin`). A consulting inquiry was read back from klrr `contact_submissions` on 2026-12-11 (fenlon11/pmOS#3655 PM2). `supabase/migrations/` apply to klrr.
- **Dashboard reads**: `PMOS_SUPABASE_URL` / `PMOS_SUPABASE_SERVICE_KEY` → `lib/supabase-platform.ts` (read-only; no-ops gracefully when unset).
- Dashboard gate: `DASHBOARD_PIN` (Matt-only). The session cookie is HMAC-signed with a key derived from `SUPABASE_SERVICE_ROLE_KEY` + the PIN (set 2026-12-13, fenlon11/pmOS#3846): rotating either signs everyone out, and login returns "not configured" if either is unset. The PIN failure limiter fails closed (503) under any production build — Vercel production (by `NODE_ENV` or `VERCEL_ENV`), previews and `next start` — when its counter is unreachable; only `next dev` skips it (set 2026-12-17, fenlon11/pmOS#4003). `/dashboard` and its `/api/*` routes live in the public prod app — treat platform-key handling as sensitive.
- Contact email: `RESEND_API_KEY`, `NOTIFICATION_EMAIL`.
- Newsletter destination (set 2026-11-15, fenlon11/pmOS#2706): `PM_NEWSLETTER_DESTINATION` = `hubspot` | `both` | `pw` (unset = `hubspot`); `PM_NEWSLETTER_PW_LIST_SLUG` = PM's list public slug in Persistent Workforce. PW calls go out only from Vercel production (`lib/live-forms.ts`).

## Brand rules (BRAND.md is law on this surface)

- **No Rabbit Golf anywhere customer-facing** — not products list, footer, deck, or careers (`lib/products-data.ts` enforces; only Persistent Workforce listed).
- Forbidden copy terms: "platform" as modifier, "AI-powered" as adjective, synergy, journey, transformation, ecosystem, holistic/end-to-end, unlock, next-generation, revolutionary, empower/enable/accelerate (vague), solutions, leverage. Preferred: product, build/ship, portfolio, operator, customer, factory, compound.
- Colours, type, spacing and radii come from pmOS `projects/persistent-momentum/design-tokens.json` + `DESIGN-SYSTEM.md` (BRAND.md palette, Inter) since 2026-10-17 (fenlon11/pmOS#942). Token names stay shared with the PW site so components can move between sites.

## Design tokens + design-sync

Tokens are CSS vars in the generated `/* tokens:start */…/* tokens:end */` block of `app/globals.css` (re-exposed via Tailwind `@theme inline`; light theme only), written by `scripts/tokens.mjs` from `tokens/design-tokens.json` (committed copy — Vercel builds this repo alone) and `tokens/site-tokens.json` (site-only colours BRAND.md lacks: form errors, dashboard charts). Never hand-edit the block or write a raw hex in code: SVG/OG-image code reads `lib/theme.ts`. A Claude Design reverse-sync edit to the block is overwritten by the next `npm run tokens` — token changes land in pmOS `design-tokens.json` first. The `com.pmos.pmweb-design-sync` LaunchAgent reconciles them bidirectionally with Claude Design — **its source of truth is the worktree `~/pmOS/.claude/worktrees/pmweb-design-source` (branch `design-source` tracking origin/main), not this checkout**. Token edits on main drive the forward sync; Claude Design edits come back as `design/reverse-sync-<date>` branches for review. It syncs tokens, it does not deploy code.

## Gotchas

- `next.config.ts` has permanent 308 redirects: `/portfolio`, `/products*` and `/pmos*` → `/about` (portfolio page retired in the 2026-10-10 AI news reset; pmOS is internal-only since 2026-05-15). Don't recreate those routes.
- **`pm-analytics-sync/` is a nested independent git repo** (CF Worker syncing RevenueCat + ASC metrics into pmOS Supabase every 6h) — excluded from `tsconfig.json`, not part of the Next.js build, has its own wrangler secrets. Don't stage it from this repo.
- **No personal name, home address or phone on any public page, feed or structured data** (Matt, 2026-10-10). Reviewer credit is the role in `content/reviewers.ts` ("a second AI review"; no person approves each article, so never write that one does, set 2026-12-24). Elle Evate is the Head of AI Content and is always disclosed as AI — "(AI)" on every byline, never `Person` in JSON-LD, never `reviewedBy`.
- **Local `next start`/`next dev` and Vercel previews never submit to live HubSpot forms** (set 2026-11-07, fenlon11/pmOS#2343): `lib/live-forms.ts` passes the form GUID only when `VERCEL_ENV=production`, whatever the shell exports (a local run leaked 7 test inquiries 2026-10-31). Set `PM_ALLOW_LIVE_FORMS=1` only for a deliberate live test.
- **Agent branches get no Vercel build** (set 2026-11-17, fenlon11/pmOS#2756): `vercel.json` `git.deploymentEnabled` turns off `loop/**`, `analyze/**`, `market/**` and `plan/**` (guarded by `lib/vercel-branch-builds.test.ts`). To get a preview of one, push it under another prefix (e.g. `fix/…`).
- Persistent Sales was retired 2026-10-10 (Matt: "It's all Persistent Workforce now"). Don't re-add it or link sales.persistentmomentum.com.

## Key files

`app/globals.css` (tokens) · `lib/products-data.ts` (canonical product list + RG exclusion) · `lib/supabase.ts` / `lib/supabase-platform.ts` · `next.config.ts` (redirects) · `.env.example` (full env catalog) · `components/dashboard/` (14 Command Center widgets).
