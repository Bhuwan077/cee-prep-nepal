-- CEE Prep Nepal: 0004_subscription_payment_rpcs.sql
-- Payment intents, idempotent subscription activation/renewal, and audited admin operations.

CREATE OR REPLACE FUNCTION public.create_manual_payment_order(
  p_plan_id UUID,
  p_provider TEXT DEFAULT 'manual_bank'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_plan public.plans%ROWTYPE;
  v_payment_id UUID;
  v_reference TEXT;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED' USING ERRCODE = '42501';
  END IF;

  IF p_provider NOT IN ('manual_bank', 'esewa', 'khalti') THEN
    RAISE EXCEPTION 'UNSUPPORTED_PAYMENT_PROVIDER' USING ERRCODE = '23514';
  END IF;

  SELECT * INTO v_plan FROM public.plans WHERE id = p_plan_id AND is_active = true;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'PLAN_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  v_reference := 'CEE-' || to_char(NOW(), 'YYYYMMDDHH24MISS') || '-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 6);

  INSERT INTO public.payments (
    user_id,
    plan_id,
    provider,
    merchant_reference,
    amount_npr,
    currency,
    status
  )
  VALUES (
    v_user_id,
    v_plan.id,
    p_provider,
    v_reference,
    v_plan.price_npr,
    'NPR',
    'pending'
  )
  RETURNING id INTO v_payment_id;

  RETURN jsonb_build_object(
    'payment_id', v_payment_id,
    'merchant_reference', v_reference,
    'amount_npr', v_plan.price_npr,
    'plan_name', v_plan.name,
    'duration_days', v_plan.duration_days
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.submit_manual_payment_proof(
  p_payment_id UUID,
  p_provider_transaction_id TEXT,
  p_proof_file_path TEXT DEFAULT NULL,
  p_payer_note TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_payment public.payments%ROWTYPE;
  v_clean_ref TEXT := NULLIF(trim(p_provider_transaction_id), '');
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED' USING ERRCODE = '42501';
  END IF;

  IF v_clean_ref IS NULL OR char_length(v_clean_ref) < 4 THEN
    RAISE EXCEPTION 'VALID_TRANSACTION_REFERENCE_REQUIRED' USING ERRCODE = '23514';
  END IF;

  SELECT * INTO v_payment
  FROM public.payments
  WHERE id = p_payment_id
  FOR UPDATE;

  IF NOT FOUND OR v_payment.user_id <> v_user_id THEN
    RAISE EXCEPTION 'PAYMENT_NOT_FOUND' USING ERRCODE = '42501';
  END IF;

  IF v_payment.provider <> 'manual_bank' THEN
    RAISE EXCEPTION 'INVALID_PROVIDER_FOR_MANUAL_PROOF' USING ERRCODE = '23514';
  END IF;

  IF v_payment.status NOT IN ('pending', 'rejected') THEN
    RAISE EXCEPTION 'PAYMENT_ALREADY_SUBMITTED_OR_FINALIZED' USING ERRCODE = '23514';
  END IF;

  UPDATE public.payments
  SET
    provider_transaction_id = v_clean_ref,
    proof_file_path = NULLIF(trim(COALESCE(p_proof_file_path, '')), ''),
    payer_note = NULLIF(trim(COALESCE(p_payer_note, '')), ''),
    status = 'submitted',
    failure_reason = NULL
  WHERE id = p_payment_id;

  RETURN jsonb_build_object(
    'payment_id', p_payment_id,
    'status', 'submitted'
  );
END;
$$;

-- Core idempotent payment verification & subscription activation
CREATE OR REPLACE FUNCTION public.activate_subscription_from_payment(
  p_payment_id UUID,
  p_provider_transaction_id TEXT,
  p_verified_amount NUMERIC,
  p_provider_payload JSONB DEFAULT '{}'::jsonb,
  p_actor_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_payment public.payments%ROWTYPE;
  v_plan public.plans%ROWTYPE;
  v_existing_sub public.subscriptions%ROWTYPE;
  v_base_expiry TIMESTAMPTZ;
  v_new_expiry TIMESTAMPTZ;
  v_sub_id UUID;
BEGIN
  SELECT * INTO v_payment
  FROM public.payments
  WHERE id = p_payment_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PAYMENT_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  -- Idempotency check: prevent duplicate subscriptions on repeated callbacks
  IF v_payment.status = 'verified' THEN
    SELECT id INTO v_sub_id FROM public.subscriptions WHERE payment_id = v_payment.id LIMIT 1;
    RETURN jsonb_build_object(
      'payment_id', v_payment.id,
      'subscription_id', v_sub_id,
      'already_verified', true
    );
  END IF;

  IF v_payment.status IN ('refunded', 'failed') THEN
    RAISE EXCEPTION 'PAYMENT_NOT_ELIGIBLE_FOR_ACTIVATION' USING ERRCODE = '23514';
  END IF;

  IF p_verified_amount IS DISTINCT FROM v_payment.amount_npr THEN
    UPDATE public.payments
    SET
      status = 'failed',
      failure_reason = format('Amount mismatch: expected NPR %s, received NPR %s', v_payment.amount_npr, p_verified_amount),
      provider_payload = COALESCE(p_provider_payload, '{}'::jsonb)
    WHERE id = p_payment_id;

    RAISE EXCEPTION 'PAYMENT_AMOUNT_MISMATCH' USING ERRCODE = '23514';
  END IF;

  SELECT * INTO v_plan FROM public.plans WHERE id = v_payment.plan_id;

  -- Expire any past-due active rows first
  UPDATE public.subscriptions
  SET status = 'expired'
  WHERE user_id = v_payment.user_id
    AND status = 'active'
    AND expires_at <= NOW();

  -- Check currently active subscription to apply renewal extension rule
  SELECT * INTO v_existing_sub
  FROM public.subscriptions
  WHERE user_id = v_payment.user_id
    AND status = 'active'
    AND expires_at > NOW()
  ORDER BY expires_at DESC
  LIMIT 1
  FOR UPDATE;

  IF FOUND THEN
    v_base_expiry := v_existing_sub.expires_at;
    UPDATE public.subscriptions SET status = 'expired' WHERE id = v_existing_sub.id;
  ELSE
    v_base_expiry := NOW();
  END IF;

  v_new_expiry := v_base_expiry + make_interval(days => v_plan.duration_days);

  INSERT INTO public.subscriptions (
    user_id,
    plan_id,
    payment_id,
    source,
    status,
    starts_at,
    expires_at,
    created_by
  )
  VALUES (
    v_payment.user_id,
    v_plan.id,
    v_payment.id,
    'payment',
    'active',
    NOW(),
    v_new_expiry,
    p_actor_id
  )
  RETURNING id INTO v_sub_id;

  UPDATE public.payments
  SET
    status = 'verified',
    provider_transaction_id = COALESCE(NULLIF(trim(p_provider_transaction_id), ''), provider_transaction_id),
    verified_by = p_actor_id,
    verified_at = NOW(),
    provider_payload = COALESCE(p_provider_payload, '{}'::jsonb),
    failure_reason = NULL
  WHERE id = p_payment_id;

  IF p_actor_id IS NOT NULL THEN
    INSERT INTO public.admin_audit_logs (actor_id, action, entity_type, entity_id, new_values, reason)
    VALUES (
      p_actor_id,
      'payment_verified_and_subscription_activated',
      'payments',
      p_payment_id::text,
      jsonb_build_object(
        'subscription_id', v_sub_id,
        'user_id', v_payment.user_id,
        'plan_code', v_plan.code,
        'expires_at', v_new_expiry
      ),
      'Verified payment transaction'
    );
  END IF;

  RETURN jsonb_build_object(
    'payment_id', p_payment_id,
    'subscription_id', v_sub_id,
    'expires_at', v_new_expiry,
    'already_verified', false
  );
END;
$$;

-- Restrict direct invocation of internal activation RPC to service role or admin wrapper
REVOKE EXECUTE ON FUNCTION public.activate_subscription_from_payment(UUID, TEXT, NUMERIC, JSONB, UUID) FROM PUBLIC, anon, authenticated;

-- Admin wrapper to verify manual bank transfers
CREATE OR REPLACE FUNCTION public.admin_verify_payment(
  p_payment_id UUID,
  p_reason TEXT DEFAULT 'Manual bank transfer verified'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_payment public.payments%ROWTYPE;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'FORBIDDEN' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_payment FROM public.payments WHERE id = p_payment_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'PAYMENT_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  RETURN public.activate_subscription_from_payment(
    p_payment_id,
    COALESCE(v_payment.provider_transaction_id, v_payment.merchant_reference),
    v_payment.amount_npr,
    jsonb_build_object('manual_verification_note', p_reason),
    v_admin_id
  );
END;
$$;

-- Admin reject or refund payment
CREATE OR REPLACE FUNCTION public.admin_update_payment_status(
  p_payment_id UUID,
  p_status TEXT,
  p_reason TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_payment public.payments%ROWTYPE;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'FORBIDDEN' USING ERRCODE = '42501';
  END IF;

  IF p_status NOT IN ('rejected', 'failed', 'refunded') THEN
    RAISE EXCEPTION 'INVALID_ADMIN_PAYMENT_STATUS' USING ERRCODE = '23514';
  END IF;

  SELECT * INTO v_payment FROM public.payments WHERE id = p_payment_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'PAYMENT_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  UPDATE public.payments
  SET
    status = p_status,
    failure_reason = p_reason,
    verified_by = v_admin_id,
    verified_at = NOW()
  WHERE id = p_payment_id;

  IF p_status = 'refunded' THEN
    UPDATE public.subscriptions
    SET
      status = 'revoked',
      revoked_at = NOW(),
      revoke_reason = COALESCE(p_reason, 'Payment refunded')
    WHERE payment_id = p_payment_id AND status = 'active';
  END IF;

  INSERT INTO public.admin_audit_logs (actor_id, action, entity_type, entity_id, old_values, new_values, reason)
  VALUES (
    v_admin_id,
    'payment_status_' || p_status,
    'payments',
    p_payment_id::text,
    jsonb_build_object('status', v_payment.status),
    jsonb_build_object('status', p_status),
    p_reason
  );

  RETURN jsonb_build_object('payment_id', p_payment_id, 'status', p_status);
END;
$$;

-- Admin grant promotional or extended subscription access
CREATE OR REPLACE FUNCTION public.admin_grant_promotional_access(
  p_user_id UUID,
  p_duration_days INT,
  p_reason TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_existing_sub public.subscriptions%ROWTYPE;
  v_base_expiry TIMESTAMPTZ;
  v_new_expiry TIMESTAMPTZ;
  v_sub_id UUID;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'FORBIDDEN' USING ERRCODE = '42501';
  END IF;

  IF p_duration_days IS NULL OR p_duration_days < 1 OR p_duration_days > 365 THEN
    RAISE EXCEPTION 'INVALID_DURATION_DAYS' USING ERRCODE = '23514';
  END IF;

  UPDATE public.subscriptions
  SET status = 'expired'
  WHERE user_id = p_user_id AND status = 'active' AND expires_at <= NOW();

  SELECT * INTO v_existing_sub
  FROM public.subscriptions
  WHERE user_id = p_user_id AND status = 'active' AND expires_at > NOW()
  ORDER BY expires_at DESC
  LIMIT 1
  FOR UPDATE;

  IF FOUND THEN
    v_base_expiry := v_existing_sub.expires_at;
    UPDATE public.subscriptions SET status = 'expired' WHERE id = v_existing_sub.id;
  ELSE
    v_base_expiry := NOW();
  END IF;

  v_new_expiry := v_base_expiry + make_interval(days => p_duration_days);

  INSERT INTO public.subscriptions (
    user_id,
    source,
    status,
    starts_at,
    expires_at,
    created_by
  )
  VALUES (
    p_user_id,
    'promotional',
    'active',
    NOW(),
    v_new_expiry,
    v_admin_id
  )
  RETURNING id INTO v_sub_id;

  INSERT INTO public.promotional_access_logs (user_id, subscription_id, granted_by, duration_days, action_type, reason)
  VALUES (
    p_user_id,
    v_sub_id,
    v_admin_id,
    p_duration_days,
    CASE WHEN FOUND THEN 'extend' ELSE 'grant' END,
    p_reason
  );

  INSERT INTO public.admin_audit_logs (actor_id, action, entity_type, entity_id, new_values, reason)
  VALUES (
    v_admin_id,
    'promotional_access_granted',
    'subscriptions',
    v_sub_id::text,
    jsonb_build_object('user_id', p_user_id, 'duration_days', p_duration_days, 'expires_at', v_new_expiry),
    p_reason
  );

  RETURN jsonb_build_object('subscription_id', v_sub_id, 'expires_at', v_new_expiry);
END;
$$;

-- Admin revoke subscription
CREATE OR REPLACE FUNCTION public.admin_revoke_subscription(
  p_subscription_id UUID,
  p_reason TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_sub public.subscriptions%ROWTYPE;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'FORBIDDEN' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_sub FROM public.subscriptions WHERE id = p_subscription_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'SUBSCRIPTION_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  UPDATE public.subscriptions
  SET status = 'revoked', revoked_at = NOW(), revoke_reason = p_reason
  WHERE id = p_subscription_id;

  INSERT INTO public.promotional_access_logs (user_id, subscription_id, granted_by, action_type, reason)
  VALUES (v_sub.user_id, p_subscription_id, v_admin_id, 'revoke', p_reason);

  INSERT INTO public.admin_audit_logs (actor_id, action, entity_type, entity_id, old_values, new_values, reason)
  VALUES (
    v_admin_id,
    'subscription_revoked',
    'subscriptions',
    p_subscription_id::text,
    jsonb_build_object('status', v_sub.status),
    jsonb_build_object('status', 'revoked'),
    p_reason
  );

  RETURN jsonb_build_object('subscription_id', p_subscription_id, 'status', 'revoked');
END;
$$;

-- Exceptional audited admin override for verified technical failures
CREATE OR REPLACE FUNCTION public.admin_reset_free_attempt_override(
  p_user_id UUID,
  p_reason TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_profile public.profiles%ROWTYPE;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'FORBIDDEN' USING ERRCODE = '42501';
  END IF;

  IF char_length(trim(COALESCE(p_reason, ''))) < 10 THEN
    RAISE EXCEPTION 'DETAILED_AUDIT_REASON_REQUIRED' USING ERRCODE = '23514';
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'USER_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  UPDATE public.attempts
  SET is_free_entitlement_attempt = false, status = CASE WHEN status = 'in_progress' THEN 'abandoned' ELSE status END
  WHERE user_id = p_user_id AND is_free_entitlement_attempt = true;

  UPDATE public.profiles
  SET free_mock_consumed_at = NULL, free_mock_attempt_id = NULL
  WHERE id = p_user_id;

  INSERT INTO public.promotional_access_logs (user_id, granted_by, action_type, reason)
  VALUES (p_user_id, v_admin_id, 'free_attempt_reset_override', p_reason);

  INSERT INTO public.admin_audit_logs (actor_id, action, entity_type, entity_id, old_values, new_values, reason)
  VALUES (
    v_admin_id,
    'free_attempt_reset_override',
    'profiles',
    p_user_id::text,
    jsonb_build_object('free_mock_consumed_at', v_profile.free_mock_consumed_at, 'free_mock_attempt_id', v_profile.free_mock_attempt_id),
    jsonb_build_object('free_mock_consumed_at', NULL),
    p_reason
  );

  RETURN jsonb_build_object('user_id', p_user_id, 'free_mock_eligible', true);
END;
$$;

-- Admin dashboard KPIs & revenue summary
CREATE OR REPLACE FUNCTION public.admin_get_dashboard_metrics()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'FORBIDDEN' USING ERRCODE = '42501';
  END IF;

  RETURN jsonb_build_object(
    'total_students', (SELECT COUNT(*)::int FROM public.profiles WHERE role = 'student'),
    'new_registrations_7d', (SELECT COUNT(*)::int FROM public.profiles WHERE role = 'student' AND created_at >= NOW() - interval '7 days'),
    'active_subscribers', (SELECT COUNT(DISTINCT user_id)::int FROM public.subscriptions WHERE status = 'active' AND starts_at <= NOW() AND expires_at > NOW()),
    'expired_subscriptions', (SELECT COUNT(*)::int FROM public.subscriptions WHERE status = 'expired' OR (status = 'active' AND expires_at <= NOW())),
    'total_attempts', (SELECT COUNT(*)::int FROM public.attempts WHERE status IN ('submitted', 'auto_submitted')),
    'total_questions', (SELECT COUNT(*)::int FROM public.questions),
    'published_questions', (SELECT COUNT(*)::int FROM public.questions WHERE status = 'published'),
    'pending_review_questions', (SELECT COUNT(*)::int FROM public.questions WHERE status = 'pending_review'),
    'successful_payments', (SELECT COUNT(*)::int FROM public.payments WHERE status = 'verified'),
    'pending_payments', (SELECT COUNT(*)::int FROM public.payments WHERE status = 'submitted'),
    'gross_revenue_npr', (SELECT COALESCE(SUM(amount_npr), 0)::numeric(12,2) FROM public.payments WHERE status = 'verified')
  );
END;
$$;
