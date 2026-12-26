-- 0008_security_fixes.sql

-- 1. Only the exam RPCs may finalize an attempt; clients must use submit_exam_attempt().
REVOKE EXECUTE ON FUNCTION public.submit_exam_attempt_internal(UUID, BOOLEAN)
  FROM PUBLIC, anon, authenticated;

-- 2. Immediate feedback only for questions in the caller's own, still-running practice session.
CREATE OR REPLACE FUNCTION public.check_practice_question_feedback(
  p_attempt_id UUID,
  p_question_id UUID,
  p_selected_option_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_attempt public.attempts%ROWTYPE;
  v_saved JSONB;
  v_correct_option_id UUID;
  v_explanation TEXT;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_attempt FROM public.attempts WHERE id = p_attempt_id;
  IF NOT FOUND OR v_attempt.user_id <> v_user_id THEN
    RAISE EXCEPTION 'FORBIDDEN' USING ERRCODE = '42501';
  END IF;

  IF v_attempt.attempt_mode <> 'practice'
     OR COALESCE(v_attempt.practice_config->>'feedback_mode', 'end') <> 'immediate' THEN
    RAISE EXCEPTION 'IMMEDIATE_FEEDBACK_NOT_ENABLED_FOR_ATTEMPT' USING ERRCODE = '42501';
  END IF;

  IF NOT COALESCE(p_question_id = ANY(v_attempt.practice_question_ids), false) THEN
    RAISE EXCEPTION 'QUESTION_NOT_IN_ATTEMPT' USING ERRCODE = '42501';
  END IF;

  v_saved := public.save_attempt_answer(p_attempt_id, p_question_id, p_selected_option_id, false);
  IF NOT COALESCE((v_saved->>'saved')::boolean, false) THEN
    RAISE EXCEPTION 'ATTEMPT_NOT_IN_PROGRESS' USING ERRCODE = '42501';
  END IF;

  SELECT qo.id INTO v_correct_option_id
  FROM public.question_options qo
  WHERE qo.question_id = p_question_id AND qo.is_correct = true
  LIMIT 1;

  SELECT q.explanation INTO v_explanation
  FROM public.questions q
  WHERE q.id = p_question_id;

  RETURN jsonb_build_object(
    'correct_option_id', v_correct_option_id,
    'is_correct', (p_selected_option_id = v_correct_option_id),
    'explanation', v_explanation
  );
END;
$$;