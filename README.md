# Kreddt

A production-structured Next.js 14 + Prisma app for managing Ajo/Esusu contribution
groups and vendor installment ("pay small small") plans, built from the Kreddt PRD.

## Stack

- **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS
- **Backend:** Next.js API routes, service-layer architecture
- **Database:** PostgreSQL via Prisma ORM
- **Auth:** Supabase email/password auth, cookie-based SSR sessions, email verification, and role-aware route protection

## Frontend design rule

All new frontend development, redesigns, and component restructures must follow
[`FRONTEND_DESIGN_SKILLS.md`](./FRONTEND_DESIGN_SKILLS.md) as the single source
of UI/UX implementation rules for the Vendor Hub experience.

## Folder structure

```
src/
  app/                # Pages (App Router) + API routes
    api/               # REST endpoints, grouped by resource
    (auth)/login|signup
    dashboard/         # Role-based dashboard
    groups/[id]/       # Group detail: contributions, rotation wheel, payouts
    vendor/            # Vendor dashboard + installment tracking
  lib/                 # Cross-cutting: prisma client, auth/session, validation, api helpers
  services/            # Business logic, one module per domain (group, contribution,
                       # payout, vendor, dashboard, audit) — API routes stay thin and
                       # only orchestrate service calls + validation
  components/          # ui/ (primitives), layout/ (shell), groups/ (RotationWheel), vendor/
  middleware.ts        # Supabase session refresh and dashboard route protection
prisma/
  schema.prisma        # Full data model from the PRD
  seed.ts              # No demo users or passwords are seeded
```

## Getting started

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment**

   ```bash
   cp .env.example .env.local
   # Set DATABASE_URL/DIRECT_URL, Supabase URL/publishable key, and site URL.
   ```
   Set `DEMO_WALLET_ENABLED="true"` only when using an isolated demo database.
   Demo top-ups simulate funds; they do not process or verify real bank transfers.
   In Supabase Auth, enable email confirmations, set the Site URL to
   `https://kreddt.com`, and allow redirects to
   `https://kreddt.com/auth/callback` and
   `http://localhost:3000/auth/callback`. Set the Vercel Production environment
   variable `NEXT_PUBLIC_SITE_URL` to `https://kreddt.com`; keep
   `http://localhost:3000` for local development. Production auth links never
   fall back to a localhost request origin.
   Use the Supabase confirmation email template's `{{ .ConfirmationURL }}` link
   and configure Supabase Auth email delivery for confirmation and password
   recovery messages. `NEXT_PUBLIC_SUPABASE_URL` and
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are the only Supabase client settings
   needed by the app; never put a service-role key in the browser.
   After changing these settings, redeploy and request a new verification or
   password-reset email; links already sent retain their original redirect URL.
   CAC verification files are limited to 4 MB and stored in private database
   rows; only the owning vendor can retrieve their document.

   Apply the pending migrations before testing signup or vendor onboarding:

   ```bash
   npx prisma migrate deploy
   ```

3. **Set up the database**

   ```bash
   npx prisma migrate dev --name init
   npm run seed   # confirms that no demo accounts are seeded
   ```

4. **Run the app**
   ```bash
   npm run dev
   ```
   Visit http://localhost:3000

## Vendor Hub DB checklist

Run this before testing Vendor Hub pages to catch schema drift and missing tables/columns:

```bash
npm run db:check
```

This verifies:

- Required tables (`User`, `Product`, `Installment`, `Payment`, `WalletWithdrawal`, `CustomerWallet`, `CustomerWalletTransaction`, `VendorBusinessProfile`, `VendorCustomer`, `ProductPackage`, `ProductPackageItem`, `VendorPolicyTemplate`, `AuditLog`)
- Required Installment policy columns
- Required indexes/foreign keys
- Required migrations (`0006_policy_templates`, `0007_policy_schema_repair`, `0015_customer_wallet`, `0016_auth_onboarding`, `0017_supabase_auth`, `0018_remove_legacy_password_reset`, `0019_vendor_business_profile_sync`, `0020_vendor_customer_ownership`, `0021_lock_down_public_data_api`)

Vendor customer records are scoped by the `(vendorId, customerId)` association.
The ownership migration backfills customers from existing vendor installment
plans and customer-creation audit entries; older customer records with neither
source must be added again by their vendor rather than shared globally.
The app accesses database records only through its authenticated Next.js APIs;
RLS denies direct Supabase Data API access to application tables.

If connectivity fails:

- Set `DATABASE_URL` to the Supabase pooler URL (usually `:6543`, with `sslmode=require`).
- Set `DIRECT_URL` to session mode URL (usually `:5432`, with `sslmode=require`).
- Keep `PRISMA_USE_DIRECT_URL="false"` unless you explicitly need direct connection mode.

## Authentication

Users register as a Kreddt Vendor or Kreddt Customer with an email address and
password. New accounts must verify their email before accessing a dashboard.
The verification callback links the Supabase user ID to the app profile; the
profile's database role is used for authorization, not editable auth metadata.
Sign-in, password recovery, and password changes use Supabase Auth.

No sample account credentials are shipped or generated by `npm run seed`.

## Business rules enforced in the service layer

- A contribution amount must exactly match the group's configured `contribution_amount`.
- Payouts complete strictly in `payout_order` sequence; the API rejects out-of-order
  or duplicate completion (guarded with a DB transaction).
- Installment `balance` is clamped at zero and a plan cannot accept a payment larger
  than its outstanding balance.
- Vendor customer directories and vendor-owned products, packages, installment
  plans, payments, policy templates, and withdrawals are scoped to the authenticated
  vendor; customer contact details are stored per vendor relationship.
- Every contribution, payout, and payment write is mirrored into an append-only
  `AuditLog` table (`services/auditService.ts`).

## What's implemented vs. left as next steps

**Implemented (MVP scope from PRD §14):** auth + RBAC, group creation, member
management with auto/manual payout order, contribution recording + defaulter
detection, payout sequence generation + strict-order completion, vendor products,
installment plans, payment recording, role-based dashboards.

**Left for you to extend (PRD §15, post-MVP):** WhatsApp/SMS reminders (the manual
"trigger reminder" hook in §4.7 is a good place to wire this in), Paystack payment
integration, CSV/PDF report export, analytics, and credit scoring.
