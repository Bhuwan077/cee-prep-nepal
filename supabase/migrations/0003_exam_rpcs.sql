-- CEE Prep Nepal: 0003_exam_rpcs.sql
-- Server-authoritative examination, practice, grading, and analytics RPC functions.

CREATE OR REPLACE FUNCTION public.submit_exam_attempt_internal(
  p_attempt_id UUID,
  p_is_auto BOOLEAN DEFAULT false
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_attempt public.attempts%ROWTYPE;
  v_correct_mark NUMERIC(4,2) := 1.00;
  v_negative_mark NUMERIC(4,2) := 0.25;
  v_correct INT := 0;
  v_incorrect INT := 0;
  v_unanswered INT := 0;
  v_total INT := 0;
  v_attempted INT := 0;
  v_score NUMERIC(6,2) := 0.00;
  v_max_score NUMERIC(6,2) := 0.00;
  v_accuracy NUMERIC(5,2) := NULL;
  v_subject_breakdown JSONB := '[]'::jsonb;
  v_topic_breakdown JSONB := '[]'::jsonb;
  v_submitted_at TIMESTAMPTZ;
  v_elapsed_seconds INT;
BEGIN
  SELECT * INTO v_attempt
  FROM public.attempts
  WHERE id = p_attempt_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'ATTEMPT_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  -- Idempotent return when already finalized
  IF v_attempt.status IN ('submitted', 'auto_submitted') THEN
    RETURN jsonb_build_object(
      'attempt_id', v_attempt.id,
      'status', v_attempt.status,
      'score', v_attempt.score,
      'max_score', v_attempt.max_score,
      'correct_count', v_attempt.correct_count,
      'incorrect_count', v_attempt.incorrect_count,
      'unanswered_count', v_attempt.unanswered_count,
      'accuracy_percent', v_attempt.accuracy_percent,
      'already_submitted', true
    );
  END IF;

  IF v_attempt.test_id IS NOT NULL THEN
    SELECT correct_mark, negative_mark
    INTO v_correct_mark, v_negative_mark
    FROM public.tests
    WHERE id = v_attempt.test_id;
  END IF;

  -- Update per-answer correctness flags for answered questions
  UPDATE public.attempt_answers aa
  SET is_correct = CASE
    WHEN aa.selected_option_id IS NULL THEN NULL
    ELSE COALESCE((
      SELECT qo.is_correct
      FROM public.question_options qo
      WHERE qo.id = aa.selected_option_id AND qo.question_id = aa.question_id
    ), false)
  END
  WHERE aa.attempt_id = p_attempt_id;

  -- Build unified question set for this attempt (mock test or custom practice)
  WITH attempt_q AS (
    SELECT tq.question_id, tq.position, q.subject_id, q.topic_id
    FROM public.test_questions tq
    JOIN public.questions q ON q.id = tq.question_id
    WHERE v_attempt.test_id IS NOT NULL AND tq.test_id = v_attempt.test_id
    UNION ALL
    SELECT u.qid AS question_id, u.ord::int AS position, q.subject_id, q.topic_id
    FROM unnest(COALESCE(v_attempt.practice_question_ids, ARRAY[]::uuid[])) WITH ORDINALITY AS u(qid, ord)
    JOIN public.questions q ON q.id = u.qid
    WHERE v_attempt.test_id IS NULL
  ),
  graded AS (
    SELECT
      aq.question_id,
      aq.subject_id,
      aq.topic_id,
      aa.selected_option_id,
      COALESCE(aa.is_correct, false) AS is_correct_bool
    FROM attempt_q aq
    LEFT JOIN public.attempt_answers aa
      ON aa.attempt_id = p_attempt_id AND aa.question_id = aq.question_id
  )
  SELECT
    COUNT(*)::int,
    COUNT(*) FILTER (WHERE selected_option_id IS NOT NULL AND is_correct_bool = true)::int,
    COUNT(*) FILTER (WHERE selected_option_id IS NOT NULL AND is_correct_bool = false)::int,
    COUNT(*) FILTER (WHERE selected_option_id IS NULL)::int
  INTO v_total, v_correct, v_incorrect, v_unanswered
  FROM graded;

  v_attempted := v_correct + v_incorrect;
  v_score := ROUND((v_correct * v_correct_mark) - (v_incorrect * v_negative_mark), 2);
  v_max_score := ROUND(v_total * v_correct_mark, 2);
  v_accuracy := CASE
    WHEN v_attempted > 0 THEN ROUND((v_correct::numeric / v_attempted::numeric) * 100, 2)
    ELSE NULL
  END;

  -- Subject breakdown
  WITH attempt_q AS (
    SELECT tq.question_id, q.subject_id
    FROM public.test_questions tq
    JOIN public.questions q ON q.id = tq.question_id
    WHERE v_attempt.test_id IS NOT NULL AND tq.test_id = v_attempt.test_id
    UNION ALL
    SELECT u.qid AS question_id, q.subject_id
    FROM unnest(COALESCE(v_attempt.practice_question_ids, ARRAY[]::uuid[])) AS u(qid)
    JOIN public.questions q ON q.id = u.qid
    WHERE v_attempt.test_id IS NULL
  ),
  sub_agg AS (
    SELECT
      s.id AS subject_id,
      s.name AS subject_name,
      s.slug AS subject_slug,
      s.display_order,
      COUNT(*)::int AS total_questions,
      COUNT(*) FILTER (WHERE aa.selected_option_id IS NOT NULL AND COALESCE(aa.is_correct, false) = true)::int AS correct_count,
      COUNT(*) FILTER (WHERE aa.selected_option_id IS NOT NULL AND COALESCE(aa.is_correct, false) = false)::int AS incorrect_count,
      COUNT(*) FILTER (WHERE aa.selected_option_id IS NULL)::int AS unanswered_count
    FROM attempt_q aq
    JOIN public.subjects s ON s.id = aq.subject_id
    LEFT JOIN public.attempt_answers aa
      ON aa.attempt_id = p_attempt_id AND aa.question_id = aq.question_id
    GROUP BY s.id, s.name, s.slug, s.display_order
  )
  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'subject_id', subject_id,
      'subject_name', subject_name,
      'subject_slug', subject_slug,
      'total_questions', total_questions,
      'correct_count', correct_count,
      'incorrect_count', incorrect_count,
      'unanswered_count', unanswered_count,
      'score', ROUND((correct_count * v_correct_mark) - (incorrect_count * v_negative_mark), 2),
      'max_score', ROUND(total_questions * v_correct_mark, 2),
      'accuracy_percent', CASE
        WHEN (correct_count + incorrect_count) > 0
          THEN ROUND((correct_count::numeric / (correct_count + incorrect_count)::numeric) * 100, 2)
        ELSE NULL
      END
    ) ORDER BY display_order
  ), '[]'::jsonb)
  INTO v_subject_breakdown
  FROM sub_agg;

  -- Topic breakdown
  WITH attempt_q AS (
    SELECT tq.question_id, q.subject_id, q.topic_id
    FROM public.test_questions tq
    JOIN public.questions q ON q.id = tq.question_id
    WHERE v_attempt.test_id IS NOT NULL AND tq.test_id = v_attempt.test_id
    UNION ALL
    SELECT u.qid AS question_id, q.subject_id, q.topic_id
    FROM unnest(COALESCE(v_attempt.practice_question_ids, ARRAY[]::uuid[])) AS u(qid)
    JOIN public.questions q ON q.id = u.qid
    WHERE v_attempt.test_id IS NULL
  ),
  top_agg AS (
    SELECT
      t.id AS topic_id,
      t.name AS topic_name,
      s.name AS subject_name,
      COUNT(*)::int AS total_questions,
      COUNT(*) FILTER (WHERE aa.selected_option_id IS NOT NULL AND COALESCE(aa.is_correct, false) = true)::int AS correct_count,
      COUNT(*) FILTER (WHERE aa.selected_option_id IS NOT NULL AND COALESCE(aa.is_correct, false) = false)::int AS incorrect_count,
      COUNT(*) FILTER (WHERE aa.selected_option_id IS NULL)::int AS unanswered_count
    FROM attempt_q aq
    JOIN public.topics t ON t.id = aq.topic_id
    JOIN public.subjects s ON s.id = aq.subject_id
    LEFT JOIN public.attempt_answers aa
      ON aa.attempt_id = p_attempt_id AND aa.question_id = aq.question_id
    GROUP BY t.id, t.name, s.name
  )
  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'topic_id', topic_id,
      'topic_name', topic_name,
      'subject_name', subject_name,
      'total_questions', total_questions,
      'correct_count', correct_count,
      'incorrect_count', incorrect_count,
      'unanswered_count', unanswered_count,
      'accuracy_percent', CASE
        WHEN (correct_count + incorrect_count) > 0
          THEN ROUND((correct_count::numeric / (correct_count + incorrect_count)::numeric) * 100, 2)
        ELSE NULL
      END
    ) ORDER BY subject_name, topic_name
  ), '[]'::jsonb)
  INTO v_topic_breakdown
  FROM top_agg;

  v_submitted_at := CASE
    WHEN v_attempt.expires_at IS NOT NULL THEN LEAST(NOW(), v_attempt.expires_at)
    ELSE NOW()
  END;
  v_elapsed_seconds := GREATEST(0, EXTRACT(EPOCH FROM (v_submitted_at - v_attempt.started_at))::int);

  UPDATE public.attempts
  SET
    status = CASE WHEN p_is_auto THEN 'auto_submitted' ELSE 'submitted' END,
    submitted_at = v_submitted_at,
    time_spent_seconds = v_elapsed_seconds,
    total_questions = GREATEST(v_total, 1),
    correct_count = v_correct,
    incorrect_count = v_incorrect,
    unanswered_count = v_unanswered,
    score = v_score,
    max_score = v_max_score,
    accuracy_percent = v_accuracy,
    subject_breakdown = v_subject_breakdown,
    topic_breakdown = v_topic_breakdown
  WHERE id = p_attempt_id;

  RETURN jsonb_build_object(
    'attempt_id', p_attempt_id,
    'status', CASE WHEN p_is_auto THEN 'auto_submitted' ELSE 'submitted' END,
    'score', v_score,
    'max_score', v_max_score,
    'correct_count', v_correct,
    'incorrect_count', v_incorrect,
    'unanswered_count', v_unanswered,
    'accuracy_percent', v_accuracy,
    'already_submitted', false
  );
END;
$$;

-- Public authenticated RPC: start or resume an official mock examination attempt
CREATE OR REPLACE FUNCTION public.start_exam_attempt(p_test_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_profile public.profiles%ROWTYPE;
  v_test public.tests%ROWTYPE;
  v_existing public.attempts%ROWTYPE;
  v_new_attempt_id UUID;
  v_expires_at TIMESTAMPTZ;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED' USING ERRCODE = '42501';
  END IF;

  -- Lock profile row to serialize concurrent start requests for the same student
  SELECT * INTO v_profile
  FROM public.profiles
  WHERE id = v_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'PROFILE_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  IF v_profile.is_suspended THEN
    RAISE EXCEPTION 'ACCOUNT_SUSPENDED' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_test
  FROM public.tests
  WHERE id = p_test_id AND is_published = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'TEST_NOT_FOUND_OR_UNPUBLISHED' USING ERRCODE = 'P0002';
  END IF;

  -- Resume active in-progress attempt for this test if unexpired; auto-submit if expired
  SELECT * INTO v_existing
  FROM public.attempts
  WHERE user_id = v_user_id
    AND test_id = p_test_id
    AND status = 'in_progress'
  FOR UPDATE;

  IF FOUND THEN
    IF v_existing.expires_at IS NOT NULL AND v_existing.expires_at <= NOW() THEN
      PERFORM public.submit_exam_attempt_internal(v_existing.id, true);
    ELSE
      RETURN jsonb_build_object(
        'attempt_id', v_existing.id,
        'resumed', true,
        'expires_at', v_existing.expires_at
      );
    END IF;
  END IF;

  IF v_test.test_type = 'free_mock' THEN
    IF v_profile.free_mock_consumed_at IS NOT NULL
       OR EXISTS (
         SELECT 1 FROM public.attempts a
         WHERE a.user_id = v_user_id AND a.is_free_entitlement_attempt = true
       ) THEN
      RAISE EXCEPTION 'FREE_ATTEMPT_ALREADY_CONSUMED: Your lifetime free mock test attempt has already been used.'
        USING ERRCODE = 'P0001';
    END IF;
  ELSE
    IF NOT public.has_active_subscription(v_user_id) THEN
      RAISE EXCEPTION 'PREMIUM_SUBSCRIPTION_REQUIRED: Upgrade to Premium to take additional mock examinations.'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  v_expires_at := NOW() + make_interval(mins => v_test.duration_minutes);

  INSERT INTO public.attempts (
    user_id,
    test_id,
    attempt_mode,
    status,
    started_at,
    expires_at,
    total_questions,
    max_score,
    is_free_entitlement_attempt
  )
  VALUES (
    v_user_id,
    v_test.id,
    v_test.test_type,
    'in_progress',
    NOW(),
    v_expires_at,
    v_test.total_questions,
    v_test.total_marks,
    (v_test.test_type = 'free_mock')
  )
  RETURNING id INTO v_new_attempt_id;

  IF v_test.test_type = 'free_mock' THEN
    UPDATE public.profiles
    SET
      free_mock_consumed_at = NOW(),
      free_mock_attempt_id = v_new_attempt_id
    WHERE id = v_user_id;
  END IF;

  RETURN jsonb_build_object(
    'attempt_id', v_new_attempt_id,
    'resumed', false,
    'expires_at', v_expires_at
  );
END;
$$;

-- Fetch exam questions WITHOUT is_correct or explanation while attempt is active
CREATE OR REPLACE FUNCTION public.get_attempt_questions(p_attempt_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_attempt public.attempts%ROWTYPE;
  v_test_title TEXT;
  v_questions JSONB;
  v_answers JSONB;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_attempt
  FROM public.attempts
  WHERE id = p_attempt_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'ATTEMPT_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  IF v_attempt.user_id <> v_user_id AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'FORBIDDEN' USING ERRCODE = '42501';
  END IF;

  IF v_attempt.status = 'in_progress'
     AND v_attempt.expires_at IS NOT NULL
     AND v_attempt.expires_at <= NOW() THEN
    PERFORM public.submit_exam_attempt_internal(v_attempt.id, true);
    SELECT * INTO v_attempt FROM public.attempts WHERE id = p_attempt_id;
  END IF;

  IF v_attempt.test_id IS NOT NULL THEN
    SELECT title INTO v_test_title FROM public.tests WHERE id = v_attempt.test_id;
  ELSE
    v_test_title := 'Custom Practice Session';
  END IF;

  WITH attempt_q AS (
    SELECT tq.question_id, tq.position
    FROM public.test_questions tq
    WHERE v_attempt.test_id IS NOT NULL AND tq.test_id = v_attempt.test_id
    UNION ALL
    SELECT u.qid AS question_id, u.ord::int AS position
    FROM unnest(COALESCE(v_attempt.practice_question_ids, ARRAY[]::uuid[])) WITH ORDINALITY AS u(qid, ord)
    WHERE v_attempt.test_id IS NULL
  )
  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'position', aq.position,
      'question_id', q.id,
      'subject_id', s.id,
      'subject_name', s.name,
      'subject_slug', s.slug,
      'topic_id', t.id,
      'topic_name', t.name,
      'question_text', q.question_text,
      'image_path', q.image_path,
      'difficulty', q.difficulty,
      'options', (
        SELECT COALESCE(jsonb_agg(
          jsonb_build_object(
            'id', qo.id,
            'option_label', qo.option_label,
            'option_text', qo.option_text,
            'display_order', qo.display_order
          ) ORDER BY qo.display_order
        ), '[]'::jsonb)
        FROM public.question_options qo
        WHERE qo.question_id = q.id
      )
    ) ORDER BY aq.position
  ), '[]'::jsonb)
  INTO v_questions
  FROM attempt_q aq
  JOIN public.questions q ON q.id = aq.question_id
  JOIN public.subjects s ON s.id = q.subject_id
  JOIN public.topics t ON t.id = q.topic_id;

  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'question_id', aa.question_id,
      'selected_option_id', aa.selected_option_id,
      'is_marked_for_review', aa.is_marked_for_review
    )
  ), '[]'::jsonb)
  INTO v_answers
  FROM public.attempt_answers aa
  WHERE aa.attempt_id = p_attempt_id;

  RETURN jsonb_build_object(
    'attempt', jsonb_build_object(
      'id', v_attempt.id,
      'test_id', v_attempt.test_id,
      'title', v_test_title,
      'attempt_mode', v_attempt.attempt_mode,
      'practice_config', v_attempt.practice_config,
      'status', v_attempt.status,
      'started_at', v_attempt.started_at,
      'expires_at', v_attempt.expires_at,
      'server_now', NOW(),
      'total_questions', v_attempt.total_questions
    ),
    'questions', v_questions,
    'answers', v_answers
  );
END;
$$;

-- Debounced auto-save answer RPC with server-deadline validation
CREATE OR REPLACE FUNCTION public.save_attempt_answer(
  p_attempt_id UUID,
  p_question_id UUID,
  p_selected_option_id UUID DEFAULT NULL,
  p_is_marked_for_review BOOLEAN DEFAULT false
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_attempt public.attempts%ROWTYPE;
  v_question_valid BOOLEAN := false;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_attempt
  FROM public.attempts
  WHERE id = p_attempt_id
  FOR UPDATE;

  IF NOT FOUND OR v_attempt.user_id <> v_user_id THEN
    RAISE EXCEPTION 'ATTEMPT_NOT_FOUND' USING ERRCODE = '42501';
  END IF;

  IF v_attempt.status <> 'in_progress' THEN
    RETURN jsonb_build_object('saved', false, 'status', v_attempt.status);
  END IF;

  -- Grace window of 5s to accommodate in-flight network save near 00:00:00
  IF v_attempt.expires_at IS NOT NULL AND NOW() > (v_attempt.expires_at + interval '5 seconds') THEN
    PERFORM public.submit_exam_attempt_internal(p_attempt_id, true);
    RETURN jsonb_build_object('saved', false, 'expired', true, 'status', 'auto_submitted');
  END IF;

  IF v_attempt.test_id IS NOT NULL THEN
    SELECT EXISTS (
      SELECT 1 FROM public.test_questions tq
      WHERE tq.test_id = v_attempt.test_id AND tq.question_id = p_question_id
    ) INTO v_question_valid;
  ELSE
    v_question_valid := p_question_id = ANY(COALESCE(v_attempt.practice_question_ids, ARRAY[]::uuid[]));
  END IF;

  IF NOT v_question_valid THEN
    RAISE EXCEPTION 'QUESTION_NOT_IN_ATTEMPT' USING ERRCODE = '23514';
  END IF;

  IF p_selected_option_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.question_options qo
      WHERE qo.id = p_selected_option_id AND qo.question_id = p_question_id
    ) THEN
      RAISE EXCEPTION 'INVALID_OPTION_FOR_QUESTION' USING ERRCODE = '23514';
    END IF;
  END IF;

  INSERT INTO public.attempt_answers (
    attempt_id,
    question_id,
    selected_option_id,
    is_marked_for_review,
    answered_at
  )
  VALUES (
    p_attempt_id,
    p_question_id,
    p_selected_option_id,
    COALESCE(p_is_marked_for_review, false),
    CASE WHEN p_selected_option_id IS NOT NULL THEN NOW() ELSE NULL END
  )
  ON CONFLICT (attempt_id, question_id)
  DO UPDATE SET
    selected_option_id = EXCLUDED.selected_option_id,
    is_marked_for_review = EXCLUDED.is_marked_for_review,
    answered_at = CASE
      WHEN EXCLUDED.selected_option_id IS NOT NULL THEN COALESCE(attempt_answers.answered_at, NOW())
      ELSE NULL
    END,
    updated_at = NOW();

  RETURN jsonb_build_object('saved', true, 'server_now', NOW());
END;
$$;

-- Student-facing idempotent submission endpoint
CREATE OR REPLACE FUNCTION public.submit_exam_attempt(
  p_attempt_id UUID,
  p_is_auto BOOLEAN DEFAULT false
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_attempt public.attempts%ROWTYPE;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_attempt FROM public.attempts WHERE id = p_attempt_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'ATTEMPT_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  IF v_attempt.user_id <> v_user_id AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'FORBIDDEN' USING ERRCODE = '42501';
  END IF;

  RETURN public.submit_exam_attempt_internal(p_attempt_id, p_is_auto);
END;
$$;

-- Post-submission detailed result + answer key + explanations RPC
CREATE OR REPLACE FUNCTION public.get_attempt_results(p_attempt_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_attempt public.attempts%ROWTYPE;
  v_test_title TEXT;
  v_review JSONB;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_attempt FROM public.attempts WHERE id = p_attempt_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'ATTEMPT_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  IF v_attempt.user_id <> v_user_id AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'FORBIDDEN' USING ERRCODE = '42501';
  END IF;

  IF v_attempt.status NOT IN ('submitted', 'auto_submitted') THEN
    RAISE EXCEPTION 'RESULTS_LOCKED_UNTIL_SUBMISSION' USING ERRCODE = '42501';
  END IF;

  IF v_attempt.test_id IS NOT NULL THEN
    SELECT title INTO v_test_title FROM public.tests WHERE id = v_attempt.test_id;
  ELSE
    v_test_title := 'Custom Practice Session';
  END IF;

  WITH attempt_q AS (
    SELECT tq.question_id, tq.position
    FROM public.test_questions tq
    WHERE v_attempt.test_id IS NOT NULL AND tq.test_id = v_attempt.test_id
    UNION ALL
    SELECT u.qid AS question_id, u.ord::int AS position
    FROM unnest(COALESCE(v_attempt.practice_question_ids, ARRAY[]::uuid[])) WITH ORDINALITY AS u(qid, ord)
    WHERE v_attempt.test_id IS NULL
  )
  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'position', aq.position,
      'question_id', q.id,
      'subject_name', s.name,
      'topic_name', t.name,
      'question_text', q.question_text,
      'image_path', q.image_path,
      'explanation', q.explanation,
      'difficulty', q.difficulty,
      'selected_option_id', aa.selected_option_id,
      'is_correct', aa.is_correct,
      'options', (
        SELECT COALESCE(jsonb_agg(
          jsonb_build_object(
            'id', qo.id,
            'option_label', qo.option_label,
            'option_text', qo.option_text,
            'is_correct', qo.is_correct
          ) ORDER BY qo.display_order
        ), '[]'::jsonb)
        FROM public.question_options qo
        WHERE qo.question_id = q.id
      )
    ) ORDER BY aq.position
  ), '[]'::jsonb)
  INTO v_review
  FROM attempt_q aq
  JOIN public.questions q ON q.id = aq.question_id
  JOIN public.subjects s ON s.id = q.subject_id
  JOIN public.topics t ON t.id = q.topic_id
  LEFT JOIN public.attempt_answers aa
    ON aa.attempt_id = p_attempt_id AND aa.question_id = aq.question_id;

  RETURN jsonb_build_object(
    'attempt', jsonb_build_object(
      'id', v_attempt.id,
      'test_id', v_attempt.test_id,
      'title', v_test_title,
      'attempt_mode', v_attempt.attempt_mode,
      'status', v_attempt.status,
      'started_at', v_attempt.started_at,
      'submitted_at', v_attempt.submitted_at,
      'time_spent_seconds', v_attempt.time_spent_seconds,
      'total_questions', v_attempt.total_questions,
      'correct_count', v_attempt.correct_count,
      'incorrect_count', v_attempt.incorrect_count,
      'unanswered_count', v_attempt.unanswered_count,
      'score', v_attempt.score,
      'max_score', v_attempt.max_score,
      'accuracy_percent', v_attempt.accuracy_percent,
      'subject_breakdown', v_attempt.subject_breakdown,
      'topic_breakdown', v_attempt.topic_breakdown
    ),
    'questions', v_review
  );
END;
$$;

-- Immediate single-question check ONLY for active practice sessions in immediate feedback mode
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

  PERFORM public.save_attempt_answer(p_attempt_id, p_question_id, p_selected_option_id, false);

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

-- Published question availability summary for Practice Centre (never leaks unpublished questions or answers)
CREATE OR REPLACE FUNCTION public.get_practice_availability()
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb)
  FROM (
    SELECT
      s.id AS subject_id,
      s.slug AS subject_slug,
      s.name AS subject_name,
      tp.id AS topic_id,
      tp.name AS topic_name,
      COUNT(q.id)::int AS total_published,
      COUNT(q.id) FILTER (WHERE q.difficulty = 'easy')::int AS easy_count,
      COUNT(q.id) FILTER (WHERE q.difficulty = 'medium')::int AS medium_count,
      COUNT(q.id) FILTER (WHERE q.difficulty = 'hard')::int AS hard_count
    FROM public.subjects s
    JOIN public.topics tp ON tp.subject_id = s.id AND tp.is_active = true
    LEFT JOIN public.questions q
      ON q.topic_id = tp.id
      AND q.subject_id = s.id
      AND q.status = 'published'
    WHERE s.is_active = true
    GROUP BY s.id, s.slug, s.name, s.display_order, tp.id, tp.name, tp.display_order
    ORDER BY s.display_order, tp.display_order
  ) t;
$$;

-- Create a Premium Practice session
CREATE OR REPLACE FUNCTION public.create_practice_session(
  p_subject_ids UUID[] DEFAULT NULL,
  p_topic_ids UUID[] DEFAULT NULL,
  p_difficulty TEXT DEFAULT NULL,
  p_question_count INT DEFAULT 20,
  p_duration_minutes INT DEFAULT NULL,
  p_feedback_mode TEXT DEFAULT 'end',
  p_weak_topics_only BOOLEAN DEFAULT false
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_target_count INT := LEAST(GREATEST(COALESCE(p_question_count, 20), 1), 100);
  v_weak_topic_ids UUID[];
  v_question_ids UUID[];
  v_attempt_id UUID;
  v_expires_at TIMESTAMPTZ := NULL;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED' USING ERRCODE = '42501';
  END IF;

  IF NOT public.has_active_subscription(v_user_id) AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'PREMIUM_SUBSCRIPTION_REQUIRED' USING ERRCODE = '42501';
  END IF;

  IF p_weak_topics_only THEN
    SELECT ARRAY_AGG(sub.topic_id)
    INTO v_weak_topic_ids
    FROM (
      SELECT
        (tb->>'topic_id')::uuid AS topic_id,
        AVG((tb->>'accuracy_percent')::numeric) AS avg_acc
      FROM public.attempts a,
           jsonb_array_elements(a.topic_breakdown) AS tb
      WHERE a.user_id = v_user_id
        AND a.status IN ('submitted', 'auto_submitted')
        AND tb->>'accuracy_percent' IS NOT NULL
      GROUP BY (tb->>'topic_id')::uuid
      HAVING AVG((tb->>'accuracy_percent')::numeric) < 70
      ORDER BY avg_acc ASC
      LIMIT 8
    ) sub;
  END IF;

  SELECT ARRAY_AGG(q_pick.id)
  INTO v_question_ids
  FROM (
    SELECT q.id
    FROM public.questions q
    WHERE q.status = 'published'
      AND (p_subject_ids IS NULL OR array_length(p_subject_ids, 1) IS NULL OR q.subject_id = ANY(p_subject_ids))
      AND (
        CASE
          WHEN p_weak_topics_only AND v_weak_topic_ids IS NOT NULL AND array_length(v_weak_topic_ids, 1) > 0
            THEN q.topic_id = ANY(v_weak_topic_ids)
          WHEN p_topic_ids IS NOT NULL AND array_length(p_topic_ids, 1) IS NOT NULL
            THEN q.topic_id = ANY(p_topic_ids)
          ELSE true
        END
      )
      AND (p_difficulty IS NULL OR p_difficulty = '' OR q.difficulty = p_difficulty)
    ORDER BY random()
    LIMIT v_target_count
  ) q_pick;

  IF v_question_ids IS NULL OR array_length(v_question_ids, 1) IS NULL THEN
    RAISE EXCEPTION 'NO_MATCHING_PUBLISHED_QUESTIONS' USING ERRCODE = 'P0002';
  END IF;

  IF p_duration_minutes IS NOT NULL AND p_duration_minutes > 0 THEN
    v_expires_at := NOW() + make_interval(mins => LEAST(p_duration_minutes, 180));
  END IF;

  INSERT INTO public.attempts (
    user_id,
    test_id,
    attempt_mode,
    practice_config,
    practice_question_ids,
    status,
    started_at,
    expires_at,
    total_questions,
    max_score,
    is_free_entitlement_attempt
  )
  VALUES (
    v_user_id,
    NULL,
    'practice',
    jsonb_build_object(
      'feedback_mode', CASE WHEN p_feedback_mode = 'immediate' THEN 'immediate' ELSE 'end' END,
      'weak_topics_only', p_weak_topics_only,
      'difficulty', p_difficulty,
      'duration_minutes', p_duration_minutes
    ),
    v_question_ids,
    'in_progress',
    NOW(),
    v_expires_at,
    array_length(v_question_ids, 1),
    array_length(v_question_ids, 1)::numeric,
    false
  )
  RETURNING id INTO v_attempt_id;

  RETURN jsonb_build_object(
    'attempt_id', v_attempt_id,
    'question_count', array_length(v_question_ids, 1),
    'expires_at', v_expires_at
  );
END;
$$;

-- Student historical analytics summary derived from real submitted attempts
CREATE OR REPLACE FUNCTION public.get_student_analytics()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_summary JSONB;
  v_subject_stats JSONB;
  v_weak_topics JSONB;
  v_recent_trend JSONB;
  v_difficulty_stats JSONB;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'AUTHENTICATION_REQUIRED' USING ERRCODE = '42501';
  END IF;

  SELECT jsonb_build_object(
    'total_attempts', COUNT(*)::int,
    'total_questions_attempted', COALESCE(SUM(correct_count + incorrect_count), 0)::int,
    'best_score', MAX(score),
    'average_score', ROUND(AVG(score), 2),
    'overall_accuracy', CASE
      WHEN COALESCE(SUM(correct_count + incorrect_count), 0) > 0
        THEN ROUND((SUM(correct_count)::numeric / SUM(correct_count + incorrect_count)::numeric) * 100, 2)
      ELSE NULL
    END
  )
  INTO v_summary
  FROM public.attempts
  WHERE user_id = v_user_id
    AND status IN ('submitted', 'auto_submitted');

  SELECT COALESCE(jsonb_agg(sub ORDER BY sub.subject_name), '[]'::jsonb)
  INTO v_subject_stats
  FROM (
    SELECT
      sb->>'subject_name' AS subject_name,
      sb->>'subject_slug' AS subject_slug,
      SUM((sb->>'correct_count')::int)::int AS correct_count,
      SUM((sb->>'incorrect_count')::int)::int AS incorrect_count,
      SUM((sb->>'unanswered_count')::int)::int AS unanswered_count,
      CASE
        WHEN SUM((sb->>'correct_count')::int + (sb->>'incorrect_count')::int) > 0
          THEN ROUND(
            (SUM((sb->>'correct_count')::int)::numeric /
             SUM((sb->>'correct_count')::int + (sb->>'incorrect_count')::int)::numeric) * 100,
            2
          )
        ELSE NULL
      END AS accuracy_percent
    FROM public.attempts a,
         jsonb_array_elements(a.subject_breakdown) AS sb
    WHERE a.user_id = v_user_id
      AND a.status IN ('submitted', 'auto_submitted')
    GROUP BY sb->>'subject_name', sb->>'subject_slug'
  ) sub;

  SELECT COALESCE(jsonb_agg(tp ORDER BY tp.accuracy_percent ASC NULLS LAST), '[]'::jsonb)
  INTO v_weak_topics
  FROM (
    SELECT
      tb->>'topic_id' AS topic_id,
      tb->>'topic_name' AS topic_name,
      tb->>'subject_name' AS subject_name,
      SUM((tb->>'correct_count')::int)::int AS correct_count,
      SUM((tb->>'incorrect_count')::int)::int AS incorrect_count,
      CASE
        WHEN SUM((tb->>'correct_count')::int + (tb->>'incorrect_count')::int) > 0
          THEN ROUND(
            (SUM((tb->>'correct_count')::int)::numeric /
             SUM((tb->>'correct_count')::int + (tb->>'incorrect_count')::int)::numeric) * 100,
            2
          )
        ELSE NULL
      END AS accuracy_percent
    FROM public.attempts a,
         jsonb_array_elements(a.topic_breakdown) AS tb
    WHERE a.user_id = v_user_id
      AND a.status IN ('submitted', 'auto_submitted')
    GROUP BY tb->>'topic_id', tb->>'topic_name', tb->>'subject_name'
    HAVING SUM((tb->>'correct_count')::int + (tb->>'incorrect_count')::int) > 0
    LIMIT 10
  ) tp;

  SELECT COALESCE(jsonb_agg(tr ORDER BY tr.submitted_at ASC), '[]'::jsonb)
  INTO v_recent_trend
  FROM (
    SELECT
      a.id AS attempt_id,
      COALESCE(t.title, 'Practice Session') AS label,
      a.attempt_mode,
      a.score,
      a.max_score,
      a.accuracy_percent,
      a.time_spent_seconds,
      a.submitted_at
    FROM public.attempts a
    LEFT JOIN public.tests t ON t.id = a.test_id
    WHERE a.user_id = v_user_id
      AND a.status IN ('submitted', 'auto_submitted')
    ORDER BY a.submitted_at DESC
    LIMIT 15
  ) tr;

  SELECT COALESCE(jsonb_agg(df ORDER BY df.difficulty), '[]'::jsonb)
  INTO v_difficulty_stats
  FROM (
    SELECT
      q.difficulty,
      COUNT(*) FILTER (WHERE aa.selected_option_id IS NOT NULL)::int AS attempted_count,
      COUNT(*) FILTER (WHERE aa.selected_option_id IS NOT NULL AND aa.is_correct = true)::int AS correct_count,
      CASE
        WHEN COUNT(*) FILTER (WHERE aa.selected_option_id IS NOT NULL) > 0
          THEN ROUND(
            (COUNT(*) FILTER (WHERE aa.selected_option_id IS NOT NULL AND aa.is_correct = true)::numeric /
             COUNT(*) FILTER (WHERE aa.selected_option_id IS NOT NULL)::numeric) * 100,
            2
          )
        ELSE NULL
      END AS accuracy_percent
    FROM public.attempts a
    JOIN public.attempt_answers aa ON aa.attempt_id = a.id
    JOIN public.questions q ON q.id = aa.question_id
    WHERE a.user_id = v_user_id
      AND a.status IN ('submitted', 'auto_submitted')
      AND aa.selected_option_id IS NOT NULL
    GROUP BY q.difficulty
  ) df;

  RETURN jsonb_build_object(
    'summary', v_summary,
    'subject_stats', v_subject_stats,
    'weak_topics', v_weak_topics,
    'recent_trend', v_recent_trend,
    'difficulty_stats', v_difficulty_stats
  );
END;
$$;
