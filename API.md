# Backend API & RPC Reference — CEE Prep Nepal

All critical exam, grading, practice generation, subscription, and payment operations execute inside PostgreSQL `SECURITY DEFINER` RPCs or Supabase Edge Functions.

## 1. PostgreSQL RPC Functions (`public.*`)

### Examination & Practice RPCs
- **`start_exam_attempt(p_test_id UUID)`**
  - **Auth**: Authenticated student (non-suspended).
  - **Behavior**: Acquires `FOR UPDATE` row lock on `profiles`, resumes any unexpired `in_progress` attempt, auto-submits expired active attempts, checks `free_mock_consumed_at IS NULL` (for `free_mock`) or `has_active_subscription()` (for `premium_mock`), creates `attempts` row with `expires_at = NOW() + duration_minutes`, and stamps `free_mock_consumed_at`.
  - **Returns**: `{ attempt_id, resumed, expires_at }`
  - **Errors**: `FREE_ATTEMPT_ALREADY_CONSUMED`, `PREMIUM_SUBSCRIPTION_REQUIRED`, `TEST_NOT_FOUND_OR_UNPUBLISHED`.

- **`get_attempt_questions(p_attempt_id UUID)`**
  - **Auth**: Attempt owner or admin.
  - **Behavior**: Returns attempt metadata (`server_now`, `expires_at`), ordered questions, options (`id`, `option_label`, `option_text`, `display_order`), and saved `attempt_answers`. **Strips `is_correct` and `explanation`.** Auto-submits if `expires_at <= NOW()`.

- **`save_attempt_answer(p_attempt_id UUID, p_question_id UUID, p_selected_option_id UUID | null, p_is_marked_for_review BOOLEAN)`**
  - **Auth**: Attempt owner.
  - **Behavior**: Validates attempt is `in_progress` and within `expires_at + 5s` grace window; validates question belongs to attempt and option belongs to question; upserts `attempt_answers`.
  - **Returns**: `{ saved: true, server_now }` or `{ saved: false, expired: true, status: 'auto_submitted' }`.

- **`submit_exam_attempt(p_attempt_id UUID, p_is_auto BOOLEAN)`**
  - **Auth**: Attempt owner or admin.
  - **Behavior**: Locks attempt row (`FOR UPDATE`), idempotently returns stored score if already submitted, calculates `score = correct - incorrect * 0.25`, `accuracy_percent` (`NULL` when 0 attempted), `subject_breakdown`, and `topic_breakdown`.

- **`get_attempt_results(p_attempt_id UUID)`**
  - **Auth**: Attempt owner or admin.
  - **Behavior**: Requires `status IN ('submitted', 'auto_submitted')`. Returns score summary plus question-by-question review including `is_correct` and `explanation`.
  - **Errors**: `RESULTS_LOCKED_UNTIL_SUBMISSION` if called early.

- **`get_practice_availability()`**
  - **Returns**: Published question counts per subject/topic/difficulty without exposing unpublished items or answer keys.

- **`create_practice_session(p_subject_ids UUID[], p_topic_ids UUID[], p_difficulty TEXT, p_question_count INT, p_duration_minutes INT, p_feedback_mode TEXT, p_weak_topics_only BOOLEAN)`**
  - **Auth**: Active Premium subscriber (or admin).
  - **Returns**: `{ attempt_id, question_count, expires_at }`.

- **`check_practice_question_feedback(p_attempt_id UUID, p_question_id UUID, p_selected_option_id UUID)`**
  - **Auth**: Owner of an active `practice` attempt configured with `feedback_mode = 'immediate'`.
  - **Returns**: `{ correct_option_id, is_correct, explanation }`.

- **`get_student_analytics()`**
  - **Auth**: Authenticated user.
  - **Returns**: `{ summary, subject_stats, weak_topics, recent_trend, difficulty_stats }`.

### Payment & Admin RPCs
- **`create_manual_payment_order(p_plan_id UUID, p_provider TEXT)`**: Creates pending `payments` row in `NPR` with unique `merchant_reference`.
- **`submit_manual_payment_proof(p_payment_id UUID, p_provider_transaction_id TEXT, p_proof_file_path TEXT, p_payer_note TEXT)`**: Transitions manual bank payment to `submitted`.
- **`admin_verify_payment(p_payment_id UUID, p_reason TEXT)`**: Admin-only; calls internal `activate_subscription_from_payment()`, idempotently activates/extends subscription, logs audit trail.
- **`admin_update_payment_status(p_payment_id UUID, p_status TEXT, p_reason TEXT)`**: Marks `rejected`, `failed`, or `refunded` (revoking active subscription on refund) and logs audit entry.
- **`admin_grant_promotional_access(p_user_id UUID, p_duration_days INT, p_reason TEXT)`**
- **`admin_revoke_subscription(p_subscription_id UUID, p_reason TEXT)`**
- **`admin_reset_free_attempt_override(p_user_id UUID, p_reason TEXT)`**
- **`admin_upsert_question(...)`**, **`admin_bulk_import_questions(p_rows JSONB)`**, **`admin_bulk_update_question_status(...)`**, **`admin_delete_draft_question(p_question_id UUID)`**, **`admin_create_mock_test(...)`**, **`admin_get_dashboard_metrics()`**.

## 2. Supabase Edge Functions (`supabase/functions/`)

- **`POST /functions/v1/initiate-payment`**
  - Request: `{ planId: string, provider: 'manual_bank' | 'esewa' | 'khalti' }`
  - Response: `{ payment_id, merchant_reference, amount_npr, initiation }`
- **`POST /functions/v1/verify-payment`**
  - Request: `{ merchantReference: string, providerTransactionId?: string, callbackPayload?: object }`
  - Response: `{ verified: boolean, activation?: object, error?: string }`
