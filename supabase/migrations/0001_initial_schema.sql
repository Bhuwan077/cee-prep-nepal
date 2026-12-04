-- CEE Prep Nepal: 0001_initial_schema.sql
-- Normalized 16-table PostgreSQL schema with strict relational constraints and indexes.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. programs
CREATE TABLE public.programs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE CHECK (code IN ('MBBS', 'BDS', 'BSC_NURSING')),
  name TEXT NOT NULL,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  display_order SMALLINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  email TEXT NOT NULL,
  target_program_id UUID NOT NULL REFERENCES public.programs(id) ON DELETE RESTRICT,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student', 'admin')),
  is_suspended BOOLEAN NOT NULL DEFAULT false,
  suspended_reason TEXT,
  free_mock_consumed_at TIMESTAMPTZ,
  free_mock_attempt_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_profiles_email ON public.profiles(lower(email));
CREATE INDEX idx_profiles_role ON public.profiles(role);

-- 3. subjects
CREATE TABLE public.subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL UNIQUE,
  blueprint_question_count INT NOT NULL CHECK (blueprint_question_count > 0),
  blueprint_marks INT NOT NULL CHECK (blueprint_marks > 0),
  description TEXT,
  display_order SMALLINT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. topics
CREATE TABLE public.topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  syllabus_unit TEXT,
  display_order SMALLINT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (subject_id, slug),
  UNIQUE (subject_id, name)
);

CREATE INDEX idx_topics_subject_order ON public.topics(subject_id, display_order);

-- 5. questions
CREATE TABLE public.questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE RESTRICT,
  topic_id UUID NOT NULL REFERENCES public.topics(id) ON DELETE RESTRICT,
  subtopic TEXT,
  question_text TEXT NOT NULL CHECK (char_length(trim(question_text)) >= 5),
  image_path TEXT,
  explanation TEXT NOT NULL DEFAULT '',
  difficulty TEXT NOT NULL CHECK (difficulty IN ('easy', 'medium', 'hard')),
  cognitive_level TEXT NOT NULL CHECK (cognitive_level IN ('recall', 'understanding', 'application')),
  source_reference TEXT,
  content_hash TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'pending_review', 'approved', 'published', 'archived')),
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_questions_filter ON public.questions(status, subject_id, topic_id, difficulty, cognitive_level);
CREATE INDEX idx_questions_content_hash ON public.questions(content_hash) WHERE content_hash IS NOT NULL;

-- 6. question_options
CREATE TABLE public.question_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  option_label CHAR(1) NOT NULL CHECK (option_label IN ('A', 'B', 'C', 'D')),
  option_text TEXT NOT NULL CHECK (char_length(trim(option_text)) >= 1),
  is_correct BOOLEAN NOT NULL DEFAULT false,
  display_order SMALLINT NOT NULL CHECK (display_order BETWEEN 1 AND 4),
  UNIQUE (question_id, option_label),
  UNIQUE (question_id, display_order)
);

CREATE UNIQUE INDEX ux_question_options_one_correct
  ON public.question_options(question_id)
  WHERE is_correct = true;

CREATE INDEX idx_question_options_question_id ON public.question_options(question_id);

-- 7. tests
CREATE TABLE public.tests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  test_type TEXT NOT NULL CHECK (test_type IN ('free_mock', 'premium_mock')),
  duration_minutes INT NOT NULL DEFAULT 180 CHECK (duration_minutes > 0),
  total_questions INT NOT NULL DEFAULT 200 CHECK (total_questions > 0),
  total_marks NUMERIC(6,2) NOT NULL DEFAULT 200.00 CHECK (total_marks > 0),
  correct_mark NUMERIC(4,2) NOT NULL DEFAULT 1.00 CHECK (correct_mark > 0),
  negative_mark NUMERIC(4,2) NOT NULL DEFAULT 0.25 CHECK (negative_mark >= 0),
  blueprint_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_published BOOLEAN NOT NULL DEFAULT false,
  published_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX ux_tests_single_published_free_mock
  ON public.tests(test_type)
  WHERE test_type = 'free_mock' AND is_published = true;

-- 8. test_questions
CREATE TABLE public.test_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id UUID NOT NULL REFERENCES public.tests(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE RESTRICT,
  subject_id UUID NOT NULL REFERENCES public.subjects(id) ON DELETE RESTRICT,
  position INT NOT NULL CHECK (position > 0),
  UNIQUE (test_id, position),
  UNIQUE (test_id, question_id)
);

CREATE INDEX idx_test_questions_test_pos ON public.test_questions(test_id, position);

-- 9. attempts
CREATE TABLE public.attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  test_id UUID REFERENCES public.tests(id) ON DELETE RESTRICT,
  attempt_mode TEXT NOT NULL CHECK (attempt_mode IN ('free_mock', 'premium_mock', 'practice')),
  practice_config JSONB,
  practice_question_ids UUID[],
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'submitted', 'auto_submitted', 'abandoned')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  submitted_at TIMESTAMPTZ,
  time_spent_seconds INT NOT NULL DEFAULT 0 CHECK (time_spent_seconds >= 0),
  total_questions INT NOT NULL CHECK (total_questions > 0),
  correct_count INT NOT NULL DEFAULT 0 CHECK (correct_count >= 0),
  incorrect_count INT NOT NULL DEFAULT 0 CHECK (incorrect_count >= 0),
  unanswered_count INT NOT NULL DEFAULT 0 CHECK (unanswered_count >= 0),
  score NUMERIC(6,2) NOT NULL DEFAULT 0.00,
  max_score NUMERIC(6,2) NOT NULL CHECK (max_score > 0),
  accuracy_percent NUMERIC(5,2),
  subject_breakdown JSONB NOT NULL DEFAULT '[]'::jsonb,
  topic_breakdown JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_free_entitlement_attempt BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX ux_attempts_one_free_per_user
  ON public.attempts(user_id)
  WHERE is_free_entitlement_attempt = true;

CREATE UNIQUE INDEX ux_attempts_one_active_test_per_user
  ON public.attempts(user_id, test_id)
  WHERE status = 'in_progress' AND test_id IS NOT NULL;

CREATE INDEX idx_attempts_user_created ON public.attempts(user_id, created_at DESC);

-- 10. attempt_answers
CREATE TABLE public.attempt_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL REFERENCES public.attempts(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE RESTRICT,
  selected_option_id UUID REFERENCES public.question_options(id) ON DELETE RESTRICT,
  is_marked_for_review BOOLEAN NOT NULL DEFAULT false,
  is_correct BOOLEAN,
  answered_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (attempt_id, question_id)
);

CREATE INDEX idx_attempt_answers_attempt_id ON public.attempt_answers(attempt_id);

-- 11. plans
CREATE TABLE public.plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE CHECK (code IN ('monthly', 'two_month', 'six_month')),
  name TEXT NOT NULL,
  description TEXT,
  price_npr NUMERIC(10,2) NOT NULL CHECK (price_npr > 0),
  duration_days INT NOT NULL CHECK (duration_days > 0),
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT true,
  display_order SMALLINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. payments
CREATE TABLE public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  plan_id UUID NOT NULL REFERENCES public.plans(id) ON DELETE RESTRICT,
  provider TEXT NOT NULL CHECK (provider IN ('manual_bank', 'esewa', 'khalti')),
  merchant_reference TEXT NOT NULL UNIQUE,
  provider_transaction_id TEXT UNIQUE,
  amount_npr NUMERIC(10,2) NOT NULL CHECK (amount_npr > 0),
  currency TEXT NOT NULL DEFAULT 'NPR' CHECK (currency = 'NPR'),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'submitted', 'verified', 'failed', 'rejected', 'refunded')),
  proof_file_path TEXT,
  payer_note TEXT,
  provider_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  verified_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  failure_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_payments_user_created ON public.payments(user_id, created_at DESC);
CREATE INDEX idx_payments_status ON public.payments(status, created_at DESC);

-- 13. subscriptions
CREATE TABLE public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  plan_id UUID REFERENCES public.plans(id) ON DELETE RESTRICT,
  payment_id UUID UNIQUE REFERENCES public.payments(id) ON DELETE RESTRICT,
  source TEXT NOT NULL CHECK (source IN ('payment', 'promotional', 'admin_adjustment')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'expired', 'revoked')),
  starts_at TIMESTAMPTZ NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  revoke_reason TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (expires_at > starts_at)
);

CREATE INDEX idx_subscriptions_user_active ON public.subscriptions(user_id, status, expires_at DESC);

-- 14. admin_audit_logs
CREATE TABLE public.admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  old_values JSONB,
  new_values JSONB,
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_admin_audit_logs_created ON public.admin_audit_logs(created_at DESC);

-- 15. promotional_access_logs
CREATE TABLE public.promotional_access_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  subscription_id UUID REFERENCES public.subscriptions(id) ON DELETE SET NULL,
  granted_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  duration_days INT,
  action_type TEXT NOT NULL CHECK (action_type IN ('grant', 'extend', 'revoke', 'free_attempt_reset_override')),
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_promo_logs_user ON public.promotional_access_logs(user_id, created_at DESC);

-- 16. platform_settings
CREATE TABLE public.platform_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  description TEXT,
  is_public BOOLEAN NOT NULL DEFAULT false,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_subjects_updated_at BEFORE UPDATE ON public.subjects FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_topics_updated_at BEFORE UPDATE ON public.topics FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_questions_updated_at BEFORE UPDATE ON public.questions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_tests_updated_at BEFORE UPDATE ON public.tests FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_attempts_updated_at BEFORE UPDATE ON public.attempts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_attempt_answers_updated_at BEFORE UPDATE ON public.attempt_answers FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_plans_updated_at BEFORE UPDATE ON public.plans FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_payments_updated_at BEFORE UPDATE ON public.payments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_subscriptions_updated_at BEFORE UPDATE ON public.subscriptions FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_platform_settings_updated_at BEFORE UPDATE ON public.platform_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Integrity triggers:
-- 1) Prevent non-admin role/entitlement escalation on profiles
CREATE OR REPLACE FUNCTION public.guard_profile_sensitive_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.role() IN ('authenticated', 'anon') THEN
    IF NEW.role IS DISTINCT FROM OLD.role
       OR NEW.is_suspended IS DISTINCT FROM OLD.is_suspended
       OR NEW.suspended_reason IS DISTINCT FROM OLD.suspended_reason
       OR NEW.free_mock_consumed_at IS DISTINCT FROM OLD.free_mock_consumed_at
       OR NEW.free_mock_attempt_id IS DISTINCT FROM OLD.free_mock_attempt_id THEN
      IF NOT EXISTS (
        SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.role = 'admin'
      ) THEN
        RAISE EXCEPTION 'Forbidden: restricted profile columns cannot be modified by student.' USING ERRCODE = '42501';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_profiles_guard_sensitive
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_profile_sensitive_columns();

-- 2) Ensure published questions have exact topic->subject match, 4 options, 1 correct option, and explanation
CREATE OR REPLACE FUNCTION public.validate_question_before_publish()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_topic_subject_id UUID;
  v_option_count INT;
  v_correct_count INT;
BEGIN
  SELECT subject_id INTO v_topic_subject_id FROM public.topics WHERE id = NEW.topic_id;
  IF v_topic_subject_id IS NULL OR v_topic_subject_id <> NEW.subject_id THEN
    RAISE EXCEPTION 'Topic does not belong to the specified subject.' USING ERRCODE = '23514';
  END IF;

  IF NEW.status IN ('approved', 'published') THEN
    SELECT COUNT(*), COUNT(*) FILTER (WHERE is_correct)
    INTO v_option_count, v_correct_count
    FROM public.question_options
    WHERE question_id = NEW.id;

    IF v_option_count <> 4 THEN
      RAISE EXCEPTION 'Question must have exactly 4 options before approval/publishing (found %).', v_option_count USING ERRCODE = '23514';
    END IF;

    IF v_correct_count <> 1 THEN
      RAISE EXCEPTION 'Question must have exactly 1 correct option before approval/publishing.' USING ERRCODE = '23514';
    END IF;

    IF char_length(trim(COALESCE(NEW.explanation, ''))) < 5 THEN
      RAISE EXCEPTION 'Question must include an explanation before approval/publishing.' USING ERRCODE = '23514';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_questions_validate_publish
  BEFORE INSERT OR UPDATE ON public.questions
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_question_before_publish();

-- 3) Ensure tests only publish when question count matches blueprint total_questions and only published questions are attached
CREATE OR REPLACE FUNCTION public.validate_test_before_publish()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_attached_count INT;
  v_unpublished_count INT;
BEGIN
  IF NEW.is_published = true AND (OLD IS NULL OR OLD.is_published = false) THEN
    SELECT COUNT(*), COUNT(*) FILTER (WHERE q.status <> 'published')
    INTO v_attached_count, v_unpublished_count
    FROM public.test_questions tq
    JOIN public.questions q ON q.id = tq.question_id
    WHERE tq.test_id = NEW.id;

    IF v_attached_count <> NEW.total_questions THEN
      RAISE EXCEPTION 'Test cannot be published until it has % questions (currently %).', NEW.total_questions, v_attached_count USING ERRCODE = '23514';
    END IF;

    IF v_unpublished_count > 0 THEN
      RAISE EXCEPTION 'Test contains % non-published questions.', v_unpublished_count USING ERRCODE = '23514';
    END IF;

    NEW.published_at = COALESCE(NEW.published_at, NOW());
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_tests_validate_publish
  BEFORE INSERT OR UPDATE ON public.tests
  FOR EACH ROW
  EXECUTE FUNCTION public.validate_test_before_publish();

-- 4) Auto-provision student profile on Supabase Auth signup (never grants admin role)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_program_id UUID;
  v_program_code TEXT;
  v_full_name TEXT;
BEGIN
  v_program_code := UPPER(COALESCE(NEW.raw_user_meta_data->>'target_program_code', 'MBBS'));
  SELECT id INTO v_program_id FROM public.programs WHERE code = v_program_code LIMIT 1;
  IF v_program_id IS NULL THEN
    SELECT id INTO v_program_id FROM public.programs WHERE code = 'MBBS' LIMIT 1;
  END IF;

  v_full_name := NULLIF(trim(COALESCE(NEW.raw_user_meta_data->>'full_name', '')), '');
  IF v_full_name IS NULL THEN
    v_full_name := split_part(COALESCE(NEW.email, 'Student'), '@', 1);
  END IF;

  INSERT INTO public.profiles (id, full_name, email, target_program_id, role)
  VALUES (NEW.id, v_full_name, COALESCE(NEW.email, ''), v_program_id, 'student')
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();
