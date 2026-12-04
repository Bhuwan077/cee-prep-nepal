# Database Schema — CEE Prep Nepal

Migrations live in `supabase/migrations/` (`0001` through `0007`).

## 1. Tables (16 Normalized Tables)

| Table | Purpose | Key Relationships |
| :--- | :--- | :--- |
| `programs` | Target entrance streams (`MBBS`, `BDS`, `BSC_NURSING`) | Referenced by `profiles.target_program_id` |
| `profiles` | Student & admin accounts (`1:1` with `auth.users`) | `target_program_id -> programs.id`; tracks `role`, `is_suspended`, `free_mock_consumed_at` |
| `subjects` | Exam subjects & official blueprint weights | `50` Physics, `50` Chemistry, `40` Botany, `40` Zoology, `20` MAT |
| `topics` | Syllabus units under each subject | `subject_id -> subjects.id` |
| `questions` | MCQ stems, explanations, difficulty, cognitive level, review status | `subject_id -> subjects.id`, `topic_id -> topics.id`, `created_by/reviewed_by -> profiles.id` |
| `question_options` | 4 options (`A`–`D`) per question with `is_correct` flag | `question_id -> questions.id` (`ON DELETE CASCADE`) |
| `tests` | Mock examination definitions (`free_mock` / `premium_mock`) | `created_by -> profiles.id` |
| `test_questions` | Ordered question blueprint mapping for a mock test | `test_id -> tests.id`, `question_id -> questions.id`, `subject_id -> subjects.id` |
| `attempts` | Student mock and practice sessions with server timestamps & scores | `user_id -> profiles.id`, `test_id -> tests.id` |
| `attempt_answers` | Per-question student selection, review flag, and graded correctness | `attempt_id -> attempts.id`, `question_id -> questions.id`, `selected_option_id -> question_options.id` |
| `plans` | Database-driven NPR subscription packages | `monthly` (NPR 200 / 30d), `two_month` (NPR 350 / 60d), `six_month` (NPR 1,000 / 180d) |
| `payments` | Payment intents, provider references, proofs, verification metadata | `user_id -> profiles.id`, `plan_id -> plans.id`, `verified_by -> profiles.id` |
| `subscriptions` | Active/expired/revoked subscription entitlements | `user_id -> profiles.id`, `plan_id -> plans.id`, `payment_id -> payments.id` |
| `admin_audit_logs` | Immutable append-only administrative activity log | `actor_id -> profiles.id` |
| `promotional_access_logs` | Records manual grants, extensions, revocations, and free-attempt overrides | `user_id -> profiles.id`, `subscription_id -> subscriptions.id`, `granted_by -> profiles.id` |
| `platform_settings` | Public and internal JSONB configuration values | `updated_by -> profiles.id` |

## 2. Critical Constraints & Triggers
- **Exactly 4 Options & 1 Correct Option**: `UNIQUE (question_id, option_label)`, `UNIQUE (question_id, display_order)`, partial unique index `ux_question_options_one_correct ON question_options(question_id) WHERE is_correct = true`, plus `trg_questions_validate_publish` enforcing 4 options, 1 correct option, and a non-empty explanation before `approved`/`published`.
- **Test Integrity**: `UNIQUE (test_id, position)` and `UNIQUE (test_id, question_id)` on `test_questions`; partial unique index `ux_tests_single_published_free_mock` guarantees at most one published free mock test; `trg_tests_validate_publish` verifies `total_questions` published items exist before publishing.
- **One Answer Per Question Per Attempt**: `UNIQUE (attempt_id, question_id)` on `attempt_answers`.
- **Lifetime One-Free-Attempt Enforcement**:
  - `profiles.free_mock_consumed_at` stamped transactionally inside `start_exam_attempt()`.
  - Partial unique index `ux_attempts_one_free_per_user ON attempts(user_id) WHERE is_free_entitlement_attempt = true`.
  - No student `DELETE` or `UPDATE` RLS policies on `attempts`; deleting/abandoning attempts never clears `profiles.free_mock_consumed_at`.
- **Payment Uniqueness & Validity**: `UNIQUE (merchant_reference)` and `UNIQUE (provider_transaction_id)` on `payments`; `CHECK (expires_at > starts_at)` on `subscriptions`.
- **Profile Escalation Guard**: `trg_profiles_guard_sensitive` prevents non-admins from altering `role`, `is_suspended`, `free_mock_consumed_at`, or `free_mock_attempt_id`.

## 3. Indexes
- `idx_profiles_email`, `idx_profiles_role`
- `idx_topics_subject_order`
- `idx_questions_filter (status, subject_id, topic_id, difficulty, cognitive_level)` & `idx_questions_content_hash`
- `idx_question_options_question_id`
- `idx_test_questions_test_pos`
- `idx_attempts_user_created`, `ux_attempts_one_active_test_per_user`
- `idx_attempt_answers_attempt_id`
- `idx_payments_user_created`, `idx_payments_status`
- `idx_subscriptions_user_active`
- `idx_admin_audit_logs_created`, `idx_promo_logs_user`

## 4. Row Level Security (RLS) Summary
- **Catalogs (`programs`, `subjects`, `topics`, `plans`)**: Public `SELECT` on active records; admin `ALL`.
- **`questions`, `question_options`, `test_questions`**: Admin `ALL` only; students access sanitized payloads exclusively through `get_attempt_questions` and `get_attempt_results` RPCs.
- **`tests`**: Authenticated `SELECT` where `is_published = true`; admin `ALL`.
- **`attempts`, `attempt_answers`**: Student `SELECT` own rows only; mutations exclusively via server-authoritative RPCs (`start_exam_attempt`, `save_attempt_answer`, `submit_exam_attempt`, `create_practice_session`).
- **`payments`, `subscriptions`**: Student `SELECT` own rows only; admin `ALL`.
- **`admin_audit_logs`, `promotional_access_logs`**: Admin `SELECT` and `INSERT` only (no update/delete policies).
- **Storage Buckets**:
  - `question-assets` (max 2 MB, image MIME types): Public read, admin write.
  - `payment-proofs` (max 3 MB, images/PDF): Private per-user folder `{user_id}/*` write & read; admin read all.
