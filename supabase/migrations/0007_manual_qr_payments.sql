-- CEE Prep Nepal: 0007_manual_qr_payments.sql
-- Adds eSewa QR and Khalti QR manual payment providers and updates payment instructions.

ALTER TABLE public.payments
  DROP CONSTRAINT IF EXISTS payments_provider_check;

ALTER TABLE public.payments
  ADD CONSTRAINT payments_provider_check
  CHECK (provider IN ('manual_bank', 'manual_qr', 'esewa_qr', 'khalti_qr', 'esewa', 'khalti'));

CREATE OR REPLACE FUNCTION public.create_manual_payment_order(
  p_plan_id UUID,
  p_provider TEXT DEFAULT 'esewa_qr'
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

  IF p_provider NOT IN ('manual_bank', 'manual_qr', 'esewa_qr', 'khalti_qr', 'esewa', 'khalti') THEN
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
    'duration_days', v_plan.duration_days,
    'provider', p_provider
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

  IF v_payment.provider NOT IN ('manual_bank', 'manual_qr', 'esewa_qr', 'khalti_qr') THEN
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

INSERT INTO public.platform_settings (key, value, description, is_public)
VALUES (
  'bank_transfer_instructions',
  '{
    "enabled": true,
    "account_name": "Bhuwan Adhikari",
    "wallet_id": "9847685900",
    "esewa": {
      "label": "eSewa QR",
      "account_name": "Bhuwan Adhikari",
      "esewa_id": "9847685900",
      "qr_image_url": "/payments/esewa-qr.jpg"
    },
    "khalti": {
      "label": "Khalti by IME QR",
      "account_name": "Bhuwan Adhikari",
      "khalti_id": "9847685900",
      "qr_image_url": "/payments/khalti-qr.jpg"
    },
    "instructions": "Important: During payment, write your Full Name and Registered Email ID in the payment remarks/details box along with the reference code, then submit your transaction ID or receipt screenshot below."
  }'::jsonb,
  'eSewa & Khalti QR payment details and verification instructions.',
  true
)
ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value,
  description = EXCLUDED.description,
  is_public = true;
