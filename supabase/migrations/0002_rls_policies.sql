-- CEE Prep Nepal: 0002_rls_policies.sql
-- Strict Row Level Security policies across all 16 public tables + Storage buckets.

-- Helper: verify trusted admin status from profiles table (never user_metadata)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND p.role = 'admin'
      AND p.is_suspended = false
  );
$$;

-- Helper: check if a user holds an active unexpired premium subscription
CREATE OR REPLACE FUNCTION public.has_active_subscription(p_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.subscriptions s
    WHERE s.user_id = p_user_id
      AND s.status = 'active'
      AND s.starts_at <= NOW()
      AND s.expires_at > NOW()
  );
$$;

-- Enable RLS on all 16 public tables
ALTER TABLE public.programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attempt_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotional_access_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

-- 1. Public reference catalogs (programs, subjects, topics, plans, public platform_settings)
CREATE POLICY programs_select_active ON public.programs
  FOR SELECT USING (is_active = true OR public.is_admin());

CREATE POLICY programs_admin_all ON public.programs
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY subjects_select_active ON public.subjects
  FOR SELECT USING (is_active = true OR public.is_admin());

CREATE POLICY subjects_admin_all ON public.subjects
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY topics_select_active ON public.topics
  FOR SELECT USING (is_active = true OR public.is_admin());

CREATE POLICY topics_admin_all ON public.topics
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY plans_select_active ON public.plans
  FOR SELECT USING (is_active = true OR public.is_admin());

CREATE POLICY plans_admin_all ON public.plans
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY platform_settings_select_public ON public.platform_settings
  FOR SELECT USING (is_public = true OR public.is_admin());

CREATE POLICY platform_settings_admin_all ON public.platform_settings
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 2. profiles (student reads/updates own permitted columns; role/entitlement guarded by trigger)
CREATE POLICY profiles_select_own_or_admin ON public.profiles
  FOR SELECT USING (id = auth.uid() OR public.is_admin());

CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE USING (id = auth.uid()) WITH CHECK (id = auth.uid());

CREATE POLICY profiles_admin_all ON public.profiles
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 3. questions & question_options (ADMIN-ONLY direct table access to prevent answer-key/explanation leaks)
CREATE POLICY questions_admin_all ON public.questions
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY question_options_admin_all ON public.question_options
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 4. tests & test_questions
CREATE POLICY tests_select_published ON public.tests
  FOR SELECT USING (
    (auth.role() = 'authenticated' AND is_published = true)
    OR public.is_admin()
  );

CREATE POLICY tests_admin_all ON public.tests
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY test_questions_admin_all ON public.test_questions
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 5. attempts & attempt_answers (Students can read own rows; mutations happen strictly via trusted RPCs)
CREATE POLICY attempts_select_own_or_admin ON public.attempts
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY attempts_admin_select ON public.attempts
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY attempt_answers_select_own_or_admin ON public.attempt_answers
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.attempts a
      WHERE a.id = attempt_answers.attempt_id
        AND (a.user_id = auth.uid() OR public.is_admin())
    )
  );

-- 6. payments & subscriptions
CREATE POLICY payments_select_own_or_admin ON public.payments
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY payments_admin_all ON public.payments
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE POLICY subscriptions_select_own_or_admin ON public.subscriptions
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY subscriptions_admin_all ON public.subscriptions
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 7. Append-only administrative & promotional audit logs
CREATE POLICY audit_logs_admin_select ON public.admin_audit_logs
  FOR SELECT USING (public.is_admin());

CREATE POLICY audit_logs_admin_insert ON public.admin_audit_logs
  FOR INSERT WITH CHECK (public.is_admin());

CREATE POLICY promo_logs_admin_select ON public.promotional_access_logs
  FOR SELECT USING (public.is_admin());

CREATE POLICY promo_logs_admin_insert ON public.promotional_access_logs
  FOR INSERT WITH CHECK (public.is_admin());

-- 8. Storage buckets & policies (question-assets and payment-proofs)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('question-assets', 'question-assets', true, 2097152, ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']),
  ('payment-proofs', 'payment-proofs', false, 3145728, ARRAY['image/png', 'image/jpeg', 'image/webp', 'application/pdf'])
ON CONFLICT (id) DO NOTHING;

CREATE POLICY question_assets_public_read ON storage.objects
  FOR SELECT USING (bucket_id = 'question-assets');

CREATE POLICY question_assets_admin_write ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'question-assets' AND public.is_admin());

CREATE POLICY question_assets_admin_update ON storage.objects
  FOR UPDATE USING (bucket_id = 'question-assets' AND public.is_admin());

CREATE POLICY question_assets_admin_delete ON storage.objects
  FOR DELETE USING (bucket_id = 'question-assets' AND public.is_admin());

CREATE POLICY payment_proofs_student_upload ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'payment-proofs'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY payment_proofs_student_or_admin_read ON storage.objects
  FOR SELECT USING (
    bucket_id = 'payment-proofs'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );
