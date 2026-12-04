# Architecture — CEE Prep Nepal

## 1. System Overview
CEE Prep Nepal is a server-authoritative SaaS EdTech platform engineered on a zero-budget free-tier architecture:
- **Frontend SPA**: React + TypeScript + Vite + Tailwind CSS, hosted on **Cloudflare Pages** with route-level code splitting (`React.lazy`) and static security headers (`public/_headers`).
- **Database & Auth**: **Supabase PostgreSQL + Auth + Row Level Security (RLS) + Storage**.
- **Server-Side Business Logic**: Transactional `SECURITY DEFINER` PostgreSQL RPC functions and **Supabase Edge Functions** (Deno) for payment gateway callbacks and external integrations requiring secret keys.

## 2. Frontend Layering & Responsibilities
- **`src/layouts/`**: Distinct layout shells (`PublicLayout`, `StudentLayout`, `AdminLayout`) isolating public SEO pages, student study views, and protected admin operations. Examination sessions (`/exam/:attemptId`) run in a dedicated distraction-minimized shell (`ExamRunnerPage`).
- **`src/pages/`**: Route-level containers organized by domain (`public/`, `auth/`, `student/`, `exam/`, `admin/`).
- **`src/features/`**: Cross-cutting domain hooks and contexts (`AuthContext`, `useExamSession`).
- **`src/services/`**: Typed API wrappers around Supabase PostgREST queries, RPC invocations, Storage uploads, and Edge Function calls (`auth.service.ts`, `exam.service.ts`, `practice.service.ts`, `payment.service.ts`, `analytics.service.ts`, `adminQuestions.service.ts`, `adminOps.service.ts`). UI components never execute raw SQL or embed business authorization logic.
- **`src/lib/`**: Pure, side-effect-free domain helpers (`scoring.ts`, `csvImporter.ts`, `constants.ts`, `cn.ts`) verified by unit tests.

## 3. Core Data Flows

### Examination Flow
1. Student clicks **Start Test** on `/dashboard/mock-tests`.
2. `start_exam_attempt(p_test_id)` locks the student's `profiles` row (`FOR UPDATE`), checks any active unexpired `in_progress` attempt (allowing resume across refreshes/disconnects), checks entitlement (`free_mock_consumed_at IS NULL` for free mock; `has_active_subscription()` for premium mocks), creates the `attempts` row, and stamps `free_mock_consumed_at` atomically.
3. `ExamRunnerPage` calls `get_attempt_questions(p_attempt_id)`, which returns question stems and 4 options **without** `is_correct` or `explanation`, plus `server_now` and `expires_at`.
4. `useExamSession` computes `serverOffsetMs = server_now - Date.now()` so client clock tampering cannot extend the 180-minute deadline.
5. Selections debounce (`450ms`) into `save_attempt_answer()`, with failed writes queued into `sessionStorage` and retried automatically on interval and `online` events.
6. Manual submission or timer expiry triggers idempotent `submit_exam_attempt(p_attempt_id, p_is_auto)`, which locks the attempt row (`FOR UPDATE`), grades responses server-side against `question_options.is_correct` (`+1 / -0.25 / 0`), records `subject_breakdown` and `topic_breakdown`, and locks the attempt.
7. `/dashboard/results/:attemptId` invokes `get_attempt_results()`, which reveals `is_correct` and `explanation` strictly after `status IN ('submitted', 'auto_submitted')`.

### Payment & Subscription Activation Flow
1. Student chooses a database-driven NPR plan on `/dashboard/subscription`.
2. For **Manual Bank Transfer** (MVP default), `create_manual_payment_order()` creates a `pending` `payments` row with unique `merchant_reference` (`CEE-...`). Student uploads receipt to private `payment-proofs/{user_id}/...` bucket and submits `submit_manual_payment_proof()`.
3. For **eSewa / Khalti**, `initiate-payment` Edge Function creates the `payments` row and signs/initiates the gateway transaction using server-only secrets (`ESEWA_*`, `KHALTI_*`).
4. Verification (`admin_verify_payment` or `verify-payment` Edge Function) invokes `activate_subscription_from_payment()` inside a row-locked transaction that verifies exact `amount_npr`, ensures idempotency (`status = 'verified'` check), extends active subscriptions from current `expires_at` (or starts from `NOW()` if expired), and logs to `admin_audit_logs`.

## 4. Security Model
- **RLS Enabled Everywhere**: All 16 public schema tables enforce Row Level Security.
- **Zero Early Answer-Key Exposure**: Students have no direct `SELECT` access to `questions` or `question_options`; questions and results flow exclusively through `get_attempt_questions` (pre-submit, stripped) and `get_attempt_results` (post-submit).
- **Non-Bypassable Role Guard**: `profiles.role` cannot be updated by students (`guard_profile_sensitive_columns` trigger + RLS); `public.is_admin()` reads `profiles.role = 'admin'`, never `user_metadata`.
- **Free-Tier Cost Controls**: `attempt_answers` stores rows only for interacted questions; all administrative and history tables use server-side pagination (`range()`); question images are limited to 2 MB.
