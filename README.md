# CEE Prep Nepal

An independent, syllabus-aligned online medical entrance examination preparation SaaS platform for **MBBS**, **BDS**, and **BSc Nursing** candidates preparing for Nepal's **Medical Education Commission (MEC) Common Entrance Examination (MECEE-BL)**.

> **Disclaimer:** CEE Prep Nepal is an independent educational preparation platform. It is not affiliated with, endorsed by, or operated by the Medical Education Commission (MEC) or the Government of Nepal.

## Key Features
- **Freemium Business Model**:
  - **Free Plan (NPR 0)**: One lifetime full-length 200-MCQ, 180-minute mock test per account (database-enforced across refreshes, re-logins, program changes, and concurrent requests), instant server-side scoring (`+1 / -0.25 / 0`), subject breakdown, and post-submission explanations.
  - **Premium Plans (DB-driven)**: Monthly (**NPR 200 / 30 days**), Two-Month (**NPR 350 / 60 days**), and Six-Month (**NPR 1,000 / 180 days**) unlocking unlimited mock tests, subject/topic/custom practice, weak-topic drills, and Recharts analytics.
- **Server-Authoritative Examination Engine**:
  - Server-computed `expires_at` & clock-skew adjustment (`server_now`).
  - Debounced auto-save with `sessionStorage` offline retry buffer and automatic submission on timeout.
  - Answer keys (`is_correct` and `explanation`) withheld from client payloads until final submission.
- **Question Bank & Mock Test Administration**:
  - Full review workflow (`draft` → `pending_review` → `approved` → `published` → `archived`), image uploads, all-or-nothing validated CSV bulk import & export, and 200-question blueprint assembly (`50` Physics, `50` Chemistry, `40` Botany, `40` Zoology, `20` Mental Agility Test).
- **Payment Provider Abstraction**:
  - Active MVP **Admin-Verified Bank Transfer** (with private receipt uploads and signed URL inspection) plus ready-to-configure **eSewa** and **Khalti** Edge Function verification adapters.

## Tech Stack
- **Frontend**: React, TypeScript (strict), Vite, Tailwind CSS, React Router, TanStack Query, React Hook Form, Zod, Recharts, Lucide React, PapaParse
- **Backend**: Supabase (PostgreSQL, Auth, RLS, Storage, Edge Functions)
- **Hosting**: Cloudflare Pages + Supabase Free Tier
- **Testing**: Vitest, React Testing Library, Playwright

## Local Development

```bash
npm install
cp .env.example .env.local
# Populate VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local
npm run dev
```

## Verification Commands

```bash
npm run typecheck
npm run lint
npm run test
npm run build
npm run test:e2e
```

## Documentation Index
- [ARCHITECTURE.md](./ARCHITECTURE.md) — System architecture, data flows, and security model
- [DATABASE.md](./DATABASE.md) — 16 normalized PostgreSQL tables, constraints, indexes, and RLS policies
- [API.md](./API.md) — PostgreSQL RPC and Supabase Edge Function specifications
- [CONTRIBUTING.md](./CONTRIBUTING.md) — Code conventions and workflow
- [DEPLOYMENT.md](./DEPLOYMENT.md) — Supabase setup, Cloudflare Pages deployment, DNS, and scaling plan
