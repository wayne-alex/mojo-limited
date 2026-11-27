# Mojo Frontend

Next.js 16 frontend for **Mojo** — a freelance marketplace with escrow payments, skill-gated jobs, AI content checks, and survey micro-tasks.

**Live API:** `https://mojo-tau.vercel.app`
**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · shadcn/ui · SWR · Axios

---

## Table of Contents

1. [Quick Start](#quick-start)
2. [Environment Variables](#environment-variables)
3. [Project Structure](#project-structure)
4. [Routes](#routes)
5. [API Client](#api-client)
6. [Auth Flow](#auth-flow)
7. [Data Fetching (SWR Hooks)](#data-fetching-swr-hooks)
8. [Design System](#design-system)
9. [Payments (Paystack)](#payments-paystack)
10. [File Uploads (Supabase)](#file-uploads-supabase)
11. [Known Backend Gaps](#known-backend-gaps)
12. [Deployment](#deployment)
13. [Troubleshooting](#troubleshooting)

---

## Quick Start

```bash
# 1. Clone
git clone https://github.com/wayne-alex/mojo-limited.git
cd mojo-frontend

# 2. Install
npm install

# 3. Configure
cp .env.example .env.local
# Edit .env.local with the values from "Environment Variables" below

# 4. Run
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

You'll be redirected to `/login` unless you're already authenticated.

---

## Environment Variables

Create `.env.local` at the project root:

```env
# Backend API
NEXT_PUBLIC_API_URL=https://mojo-tau.vercel.app

# Supabase Storage (for file uploads)
NEXT_PUBLIC_SUPABASE_URL=https://xlubsbvhoifaeatiabpj.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-public-key>
NEXT_PUBLIC_SUPABASE_BUCKET=mojo-files

# Dev options
NEXT_PUBLIC_USE_MOCKS=0
```

| Variable | Required | Notes |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | ✅ | Backend URL. Use `http://localhost:8000` for local backend testing |
| `NEXT_PUBLIC_SUPABASE_URL` | For uploads | Your Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | For uploads | **Public** anon key, not the secret key |
| `NEXT_PUBLIC_SUPABASE_BUCKET` | For uploads | Bucket name (e.g. `mojo-files`) |
| `NEXT_PUBLIC_USE_MOCKS` | Optional | `1` to use mock data for testing UI without backend |

**Never** put `SUPABASE_SECRET_KEY` or any `sk_live_*` / `sk_test_*` keys in this file. Frontend env vars are bundled into the client JavaScript.

---

## Project Structure

```
mojo-frontend/
├── src/
│   ├── app/
│   │   ├── layout.tsx                  # Root layout, AuthProvider, Toaster
│   │   ├── page.tsx                    # Smart redirect by role
│   │   │
│   │   ├── (auth)/                     # Unauthenticated pages
│   │   │   ├── login/page.tsx
│   │   │   ├── register/page.tsx
│   │   │   └── verify-otp/page.tsx
│   │   │
│   │   ├── worker/                     # Worker role (level/skill gated)
│   │   │   ├── layout.tsx              # AppShell + wallet chip
│   │   │   ├── dashboard/page.tsx      # Job feed with lock badges
│   │   │   ├── jobs/[id]/page.tsx      # Job detail + bid + delivery + survey
│   │   │   ├── my-jobs/page.tsx        # Accepted/active jobs
│   │   │   ├── wallet/page.tsx         # Passes, earnings, withdraw
│   │   │   └── profile/page.tsx
│   │   │
│   │   ├── client/                     # Client role
│   │   │   ├── layout.tsx              # AppShell + wallet chip
│   │   │   ├── dashboard/page.tsx      # Posted jobs
│   │   │   ├── jobs/new/page.tsx       # Post job (freelance or survey)
│   │   │   ├── jobs/[id]/page.tsx      # Manage bids, approve, revise, dispute
│   │   │   ├── wallet/page.tsx         # Deposit via Paystack
│   │   │   └── profile/page.tsx
│   │   │
│   │   └── admin/                      # Admin role
│   │       ├── layout.tsx
│   │       ├── dashboard/page.tsx      # Platform metrics
│   │       └── disputes/page.tsx       # Dispute queue
│   │
│   ├── components/
│   │   ├── ui/                         # shadcn/ui primitives
│   │   ├── app-shell.tsx               # Shared header, nav, profile menu
│   │   ├── page-kit.tsx                # Pill, JobStatusBadge, PageHeader, Skeleton, StarRating
│   │   ├── job-card.tsx                # Feed row
│   │   ├── bid-card.tsx                # Bid in top-3 list
│   │   ├── notification-bell.tsx       # Notifications dropdown
│   │   ├── auth-form.tsx               # Login/register shell
│   │   └── logo.tsx
│   │
│   ├── hooks/
│   │   ├── use-jobs.ts                 # useFeed, useJob, useMyJobs, useTopBids, useSkills
│   │   ├── use-wallet.ts               # useWallet (pass + earnings + client)
│   │   ├── use-notifications.ts        # useNotifications
│   │   └── use-admin.ts                # useDashboard, useRevenue, useDisputeQueue
│   │
│   ├── lib/
│   │   ├── api.ts                      # Axios instance + JWT refresh interceptor
│   │   ├── auth.ts                     # Token storage (localStorage)
│   │   ├── types.ts                    # All API response types
│   │   ├── format.ts                   # money, timeAgo, deadlineText, pluralize, initials
│   │   ├── supabase.ts                 # Supabase storage client
│   │   ├── currency.tsx                # CurrencyProvider, useCurrency
│   │   └── utils.ts                    # cn helper
│   │
│   └── providers/
│       └── auth-provider.tsx           # Auth context, useAuth
│
├── public/
├── next.config.ts
├── package.json
└── .env.local
```

---

## Routes

| Path | Auth | Role | Description |
|---|---|---|---|
| `/` | — | any | Redirects by role |
| `/login` | Public | — | Username + password |
| `/register` | Public | — | Pick worker or client |
| `/verify-otp` | Auth | worker/client | 6-digit WhatsApp OTP |
| `/worker/dashboard` | Auth | worker | Feed with lock badges |
| `/worker/jobs/{id}` | Auth | worker | Bid, deliver, survey |
| `/worker/my-jobs` | Auth | worker | Active + past jobs |
| `/worker/wallet` | Auth | worker | Passes + earnings + withdraw |
| `/worker/profile` | Auth | worker | Edit profile + KYC |
| `/client/dashboard` | Auth | client | Posted jobs |
| `/client/jobs/new` | Auth | client | Post freelance or survey job |
| `/client/jobs/{id}` | Auth | client | Manage bids, approve |
| `/client/wallet` | Auth | client | Deposit via Paystack |
| `/client/profile` | Auth | client | Edit business name |
| `/admin/dashboard` | Auth | admin | Platform metrics |
| `/admin/disputes` | Auth | admin | Dispute queue |

Role mismatches redirect automatically — a worker visiting `/client/*` bounces back to `/worker/dashboard`.

---

## API Client

`src/lib/api.ts` — a single axios instance all pages use:

```typescript
import { api, extractError } from "@/lib/api";

// Every request gets the access token attached
const res = await api.post("/api/jobs/", { title: "..." });

// On 401, the interceptor silently refreshes the token and retries once.
// If refresh fails, the user is redirected to /login.

// Typed errors:
try {
  await api.post("/api/auth/login/", { username, password });
} catch (err) {
  toast.error(extractError(err));  // → "Incorrect password" etc.
}
```

**The refresh flow:**
1. Request fails with 401
2. Interceptor calls `POST /api/auth/refresh/` with the stored `refresh` token
3. New access token is saved
4. Original request retries with the new token
5. If refresh also fails → `clearTokens()` + redirect to `/login`

---

## Auth Flow

Tokens are stored in **`localStorage`** (keys `mojo.access`, `mojo.refresh`).

```
┌──────────┐   POST /api/auth/register/   ┌──────────┐
│ /register │ ───────────────────────────▶ │ Backend  │
└──────────┘   ← {user, tokens}            └──────────┘
     │
     ▼
┌──────────┐   POST /api/auth/otp/issue/   ┌──────────┐
│/verify-otp│ ────────────────────────────▶ │WhatsApp  │
└──────────┘   ← {otp_id, expires_at}       └──────────┘
     │
     ▼ (user reads WhatsApp)
  POST /api/auth/otp/verify/ {code}
     │
     ▼
  is_verified = true → redirect to /{role}/dashboard
```

`AuthProvider` wraps the whole app. It fetches `/api/auth/me/` on mount if a token exists. Components use `useAuth()`:

```typescript
const { user, loading, logout } = useAuth();
```

---

## Data Fetching (SWR Hooks)

All data fetching uses **SWR** for automatic revalidation and caching.

### `use-jobs.ts`

```typescript
const { jobs, isLoading, mutate } = useFeed();
const { job, mutate } = useJob(id);
const { jobs } = useMyJobs();
const { top, recommended } = useTopBids(id, job?.status === "open");
const { skills } = useSkills();
```

### `use-wallet.ts`

```typescript
const { wallet, refresh } = useWallet();
// wallet.pass.available      → passes remaining
// wallet.earnings.pending    → earned in 48h hold
// wallet.earnings.available  → withdrawable
// wallet.client.available    → client balance
```

### `use-notifications.ts`

```typescript
const { notifications, unread, refresh } = useNotifications();
```

### `use-admin.ts`

```typescript
const { data: metrics } = useDashboard();   // platform KPIs
const { data: revenue } = useRevenue();     // monthly breakdown
const { disputes } = useDisputeQueue();
```

All hooks call `mutate()` after a mutation to refresh the cached data.

---

## Design System

Built on **shadcn/ui** primitives + a custom `page-kit.tsx`:

| Component | Purpose |
|---|---|
| `<Pill tone="success\|warning\|danger\|info\|default">` | Inline status labels |
| `<JobStatusBadge status={job.status} />` | Maps JobStatus to tone + label |
| `<PageHeader title={...} backHref={...} />` | Detail page header with back link |
| `<Skeleton className="h-48" />` | Loading placeholder |
| `<StarRating value={5} onChange={setStars} />` | 1–5 star picker |

**Tone colors:**

| Tone | Use |
|---|---|
| `success` | Completed, approved, earned |
| `warning` | Delivered, pending review |
| `danger` | Disputed, rejected, AI-detected |
| `info` | In-progress, open |
| `default` | Neutral, cancelled, draft |

**Typography:** `font-heading` for titles, `tabular-nums` for money, `text-muted-foreground` for secondary text.

---

## Payments (Paystack)

**Client deposits** and **worker pass purchases** go through Paystack:

```
1. User clicks "Deposit" / "Buy Passes"
2. Frontend calls POST /api/payouts/paystack/initiate/
3. Backend returns { authorization_url, reference }
4. Frontend does window.location.href = authorization_url
5. User pays on Paystack's hosted page (M-Pesa or card)
6. Paystack webhook hits backend → wallet credited
7. User returns to the app and sees updated balance
```

The frontend **never touches Paystack keys**. All API calls to Paystack go through your Django backend.

---

## File Uploads (Supabase)

Worker deliveries and client job attachments upload to **Supabase Storage** via the frontend:

```typescript
import { uploadFile } from "@/lib/supabase";

const url = await uploadFile(file, `deliveries/${job.id}/`);
// returns: https://xxx.supabase.co/storage/v1/object/public/mojo-files/...
```

**Requirements:**

- Supabase bucket must exist (`mojo-files`)
- Bucket is **Public** (anyone with URL can view)
- RLS policy on `storage.objects` must allow `INSERT` for `anon, authenticated`
- File size: backend enforces 2 MB max; UI shows the limit

**Supported types:** PDF, DOC/DOCX, PPT/PPTX, JPG, PNG.

Fallback: if Supabase is not configured, the delivery form falls back to a URL paste field.

---

## Known Backend Gaps

These endpoints are called by the frontend but **not yet implemented** in the backend. Buttons that call them will show a red toast until the backend catches up:

| Endpoint | Used by |
|---|---|
| `PATCH /api/auth/profile/` | `/worker/profile`, `/client/profile` |
| `POST /api/auth/password/change/` | Profile pages |
| `GET /api/payouts/transactions/` | Wallet page transaction list |
| `POST /api/jobs/{id}/submit-survey/` | Survey jobs |
| `POST /api/jobs/{id}/check-ai/` | AI content detection |

These are additive — they don't break any existing flow. Once the backend deploys them, the UI works immediately with no frontend changes.

---

## Deployment

The project deploys to **Vercel** automatically on every push to `main`.

### First-time setup

```bash
# Link project to Vercel (one time)
npx vercel link

# Deploy
npx vercel --prod
```

### Required Vercel env vars

Set these in **Vercel Dashboard → Project → Settings → Environment Variables** (Production + Preview):

```
NEXT_PUBLIC_API_URL=https://mojo-tau.vercel.app
NEXT_PUBLIC_SUPABASE_URL=https://xlubsbvhoifaeatiabpj.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
NEXT_PUBLIC_SUPABASE_BUCKET=mojo-files
```

After adding env vars, **redeploy** — Vercel doesn't inject them into already-built deployments.

### Backend CORS

Your Django backend must allow the Vercel deployment origin:

```python
# backend/config/settings.py
CORS_ALLOWED_ORIGIN_REGEXES = [
    r"^https://mojo-limited\.vercel\.app$",
    r"^https://mojo-limited-[a-z0-9-]+\.vercel\.app$",  # preview URLs
    r"^http://localhost:3000$",
]
```

Without this, every API call from the deployed frontend will fail with a CORS error in the browser console.

---

## Troubleshooting

### "Network Error" on every API call

**Cause:** `NEXT_PUBLIC_API_URL` missing or wrong in Vercel env vars.

**Fix:**
1. Check Vercel → Settings → Environment Variables
2. Confirm it's set for the Production environment
3. Redeploy (`vercel --prod` or "Redeploy" in dashboard)

### "CORS policy: No 'Access-Control-Allow-Origin'"

**Cause:** Backend isn't allowing the frontend origin.

**Fix:** Add the frontend URL to `CORS_ALLOWED_ORIGIN_REGEXES` in backend `settings.py`, redeploy backend.

### "Module not found: Can't resolve 'tw-animate-css'"

**Cause:** Next.js 16's Turbopack can't resolve the `tw-animate-css` package's `exports.style` field.

**Fix:**
```bash
cp node_modules/tw-animate-css/dist/tw-animate.css ./src/app/tw-animate.css
```

Then change `src/app/globals.css` line 2 from `@import "tw-animate-css";` to `@import "./tw-animate.css";`.

### Hydration mismatch warnings (`bis_skin_checked`)

**Cause:** Browser extension (Bitdefender, ad blockers) injecting attributes before React hydrates.

**Fix:** Open the site in **incognito mode** to confirm the warnings disappear. They don't affect production and don't appear for users without those extensions.

### Tokens not persisting after refresh

**Cause:** `localStorage` cleared, or browser in a privacy mode blocking it.

**Fix:** Check DevTools → Application → Local Storage → look for `mojo.access`. If empty after login, the `setTokens()` call in the login handler isn't running.

### Build fails on Vercel but passes locally

**Cause:** Missing env vars in Vercel, or a TypeScript type added locally but not pushed.

**Fix:** Run `npm run build` locally first — if it passes, the issue is env vars (check Vercel logs for which env var is undefined).

---

## Contributing

- **Money code** (`src/lib/api.ts` token handling, wallet mutations) — be extremely careful. Test on a fresh demo account, never on production with real users.
- **Types** — always update `src/lib/types.ts` when adding a new API field. The build will fail otherwise (which is good — it catches drift).
- **Components** — reuse `page-kit.tsx` primitives. Don't invent new card/badge styles; consistency matters more than novelty.

---

## License

Proprietary · © Mojo Limited