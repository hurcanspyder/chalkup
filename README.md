# Chalkup — Peer-to-Peer Tutoring Marketplace

Chalkup connects students looking for 1-on-1 educators with verified tutors across India. Built with Next.js (App Router), Tailwind CSS, Supabase (PostgreSQL, Auth, Storage, Edge Functions), and Razorpay INR Checkout.

## Features
- **Live Student Job Board (`/`)**: Filterable by subject, mode (Online / In-Person), city, and budget range.
- **Protected Student Lead Flow**: Student phone numbers and emails are stored in `student_private_contacts` and masked on the frontend until unlocked via an atomic server-side credit deduction (`30`, `60`, or `120` Credits).
- **Credit Wallet & Razorpay Checkout (`1.2 Credits = ₹1`)**: Preset packs (Starter ₹100, Standard ₹250, Pro ₹500, Academy ₹1,000) plus Custom Top-Up (minimum ₹50). Supports both live Razorpay orders/webhooks and simulated checkout mode when API keys are omitted.
- **Post a Requirement (`/post-requirement`)**: Students post public needs and private contact details in one flow.
- **Tutor Directory (`/tutors`), Public Tutor Profiles (`/tutors/[slug]`), and Tutor Profile Editor (`/tutor/profile`)**: Includes avatar upload, credentials, reviews, and direct "Request This Tutor" inquiries.

## Immediate Local Testing
Chalkup ships with an automatic local persistent store (`.chalkup-data/db.json`) pre-populated with:
- Demo tutor account (**Rohan Deshmukh**) pre-loaded with **150 Credits**
- **8 realistic student requirement posts** (covering 30, 60, and 120 Credit unlock tiers)
- **6 detailed tutor profiles** with reviews

Run locally:
```bash
npm install
npm run dev
```

## Logo & Search Appearance
The full wordmark is in `public/chalkup-logo.png` and is used in the site header/footer and social previews. App icons in `src/app/icon.png`, `src/app/apple-icon.png`, and `src/app/favicon.ico` provide the browser/search favicon. Search metadata is set per page; `src/app/sitemap.ts` and `src/app/robots.ts` publish crawl settings. After deploying, add and verify `https://chalkup.online` in Google Search Console, submit `https://chalkup.online/sitemap.xml`, and request indexing for the homepage and tutor directory. Search rankings cannot be guaranteed; Google chooses when to crawl and refresh results, which may take days or weeks. Create useful original content and earn relevant links rather than stuffing repeated keywords.

## Connecting Supabase & Razorpay
1. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` from your Supabase project. The service-role key is server-only; never expose or commit it. The Supabase backend is enabled only when all three are present. If none are set, the app continues using the local demo store; if only some are set, startup/data access reports the missing variables rather than silently saving locally.
2. In the Supabase SQL Editor, run `supabase/migrations/001_schema.sql`, then optionally `supabase/migrations/002_seed.sql` if you want the sample tutor/request records, followed by `supabase/migrations/003_auth.sql`, `supabase/migrations/004_universal_learning.sql`, and `supabase/migrations/005_instructor_profile_extensions.sql`. The seed includes fictional demo contact data. Keep this order for a new project; existing installations that already ran 001–004 should apply 005 as the next migration.
3. In Supabase Authentication settings, enable email/password sign-in and add your app URL plus `<your-app-url>/auth/callback` to the allowed redirect URLs. Email confirmation can remain enabled; new users will receive a confirmation email before their first sign-in.
4. Restart `npm run dev`, then use **Sign in** in the header or visit `/auth/sign-up`. New accounts choose Tutor or Student and receive their own Auth user ID and profile. Tutor-only profile editing, lead unlocking, and credit purchases require a tutor account. Existing demo profiles remain seeded content and are not login accounts.
5. New requirements, tutor profiles, inquiries, wallet transactions, and uploaded avatars are stored in Supabase (avatars use the `tutor-avatars` Storage bucket). Existing local data is **not** automatically copied to Supabase.
6. To accept payments, create a Razorpay account and add its API keys to `.env.local`: `NEXT_PUBLIC_RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`. Use Test Mode keys first; UPI, cards, and netbanking are presented by Razorpay Checkout. When Supabase is configured, missing Razorpay keys disable checkout instead of simulating a payment or adding test credits.
7. For payment status updates if a customer closes Checkout before returning to the app, configure a Razorpay webhook for `payment.captured` pointing to `https://<your-app-host>/api/razorpay/webhook`, then set the webhook signing secret as `RAZORPAY_WEBHOOK_SECRET`. Keep all secrets server-side and never commit `.env.local`. Switch to Live Mode keys only after testing and completing Razorpay account activation.

The local demo database is created at `.chalkup-data/db.json` and is ignored by Git. Tutor avatar files in local mode are saved under `public/uploads/avatars/`. The demo records used to initialize a Supabase project are defined in `supabase/migrations/002_seed.sql`.

## Universal Marketplace Schema
Migration `004_universal_learning.sql` adds the initial database-managed learning categories and skills, normalized instructor/requirement skill links, optional profile and learner-contact fields, and supporting tables for credentials, verification, portfolio items, responses, saved instructors, notifications, reports, and category-based lead pricing. It preserves the legacy subject arrays, account IDs, profile slugs, existing review records, and stored lead-unlock costs. Legacy subject values that match the initial catalog are linked without removing or rewriting the original values. Profile and requirement forms read category/skill options from this catalog and continue to accept manually entered skills.

Migration `005_instructor_profile_extensions.sql` adds hourly/session pricing and the restricted portfolio-replacement function. Instructor profile code that uses these fields requires 005. The migrations have been prepared but are not automatically applied by deploying the app. Until 004 is applied, catalog controls clearly indicate setup is required and the existing manual skill entry continues to work. Review and apply each migration in the Supabase SQL Editor only after confirming the target project and taking a database backup. A category-specific price is intentionally not seeded: existing requirements continue using their stored cost and current pricing behavior until pricing is explicitly configured.
