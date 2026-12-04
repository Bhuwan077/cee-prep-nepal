-- CEE Prep Nepal: 0006_admin_question_test_rpcs.sql
-- Transactional admin RPCs for Question Bank CRUD, all-or-nothing CSV bulk import, bulk status updates, and Mock Test builder.

CREATE OR REPLACE FUNCTION public.admin_upsert_question(
  p_question_id UUID DEFAULT NULL,
  p_subject_id UUID DEFAULT NULL,
  p_topic_id UUID DEFAULT NULL,
  p_subtopic TEXT DEFAULT NULL,
  p_question_text TEXT DEFAULT '',
  p_image_path TEXT DEFAULT NULL,
  p_explanation TEXT DEFAULT '',
  p_difficulty TEXT DEFAULT 'medium',
  p_cognitive_level TEXT DEFAULT 'understanding',
  p_source_reference TEXT DEFAULT NULL,
  p_status TEXT DEFAULT 'draft',
  p_options JSONB DEFAULT '[]'::jsonb
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_qid UUID := p_question_id;
  v_opt JSONB;
  v_opt_count INT;
  v_correct_count INT;
  v_hash TEXT;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'FORBIDDEN' USING ERRCODE = '42501';
  END IF;

  SELECT COUNT(*), COUNT(*) FILTER (WHERE COALESCE((elem->>'is_correct')::boolean, false) = true)
  INTO v_opt_count, v_correct_count
  FROM jsonb_array_elements(p_options) AS elem;

  IF v_opt_count <> 4 THEN
    RAISE EXCEPTION 'EXACTLY_FOUR_OPTIONS_REQUIRED' USING ERRCODE = '23514';
  END IF;

  IF v_correct_count <> 1 THEN
    RAISE EXCEPTION 'EXACTLY_ONE_CORRECT_OPTION_REQUIRED' USING ERRCODE = '23514';
  END IF;

  v_hash := md5(lower(regexp_replace(trim(p_question_text), '\s+', ' ', 'g')));

  IF v_qid IS NULL THEN
    INSERT INTO public.questions (
      subject_id, topic_id, subtopic, question_text, image_path,
      explanation, difficulty, cognitive_level, source_reference,
      content_hash, status, created_by,
      reviewed_by, reviewed_at
    )
    VALUES (
      p_subject_id, p_topic_id, NULLIF(trim(COALESCE(p_subtopic, '')), ''),
      trim(p_question_text), NULLIF(trim(COALESCE(p_image_path, '')), ''),
      trim(COALESCE(p_explanation, '')), p_difficulty, p_cognitive_level,
      NULLIF(trim(COALESCE(p_source_reference, '')), ''),
      v_hash, 'draft', v_admin_id,
      CASE WHEN p_status IN ('approved', 'published') THEN v_admin_id ELSE NULL END,
      CASE WHEN p_status IN ('approved', 'published') THEN NOW() ELSE NULL END
    )
    RETURNING id INTO v_qid;
  ELSE
    UPDATE public.questions
    SET
      subject_id = p_subject_id,
      topic_id = p_topic_id,
      subtopic = NULLIF(trim(COALESCE(p_subtopic, '')), ''),
      question_text = trim(p_question_text),
      image_path = NULLIF(trim(COALESCE(p_image_path, '')), ''),
      explanation = trim(COALESCE(p_explanation, '')),
      difficulty = p_difficulty,
      cognitive_level = p_cognitive_level,
      source_reference = NULLIF(trim(COALESCE(p_source_reference, '')), ''),
      content_hash = v_hash,
      status = 'draft'
    WHERE id = v_qid;

    DELETE FROM public.question_options WHERE question_id = v_qid;
  END IF;

  FOR v_opt IN SELECT * FROM jsonb_array_elements(p_options)
  LOOP
    INSERT INTO public.question_options (
      question_id, option_label, option_text, is_correct, display_order
    )
    VALUES (
      v_qid,
      UPPER(trim(v_opt->>'option_label')),
      trim(v_opt->>'option_text'),
      COALESCE((v_opt->>'is_correct')::boolean, false),
      (v_opt->>'display_order')::smallint
    );
  END LOOP;

  -- Now promote to target status (trigger validates 4 options, 1 correct, and explanation)
  IF p_status <> 'draft' THEN
    UPDATE public.questions
    SET
      status = p_status,
      reviewed_by = CASE WHEN p_status IN ('approved', 'published') THEN v_admin_id ELSE reviewed_by END,
      reviewed_at = CASE WHEN p_status IN ('approved', 'published') THEN NOW() ELSE reviewed_at END
    WHERE id = v_qid;
  END IF;

  INSERT INTO public.admin_audit_logs (actor_id, action, entity_type, entity_id, new_values)
  VALUES (
    v_admin_id,
    CASE WHEN p_question_id IS NULL THEN 'question_created' ELSE 'question_updated' END,
    'questions',
    v_qid::text,
    jsonb_build_object('status', p_status, 'subject_id', p_subject_id, 'topic_id', p_topic_id)
  );

  RETURN v_qid;
END;
$$;

-- Atomic all-or-nothing CSV bulk import
CREATE OR REPLACE FUNCTION public.admin_bulk_import_questions(p_rows JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_row JSONB;
  v_inserted_count INT := 0;
  v_qid UUID;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'FORBIDDEN' USING ERRCODE = '42501';
  END IF;

  IF jsonb_typeof(p_rows) <> 'array' OR jsonb_array_length(p_rows) = 0 THEN
    RAISE EXCEPTION 'NO_ROWS_PROVIDED' USING ERRCODE = '23514';
  END IF;

  FOR v_row IN SELECT * FROM jsonb_array_elements(p_rows)
  LOOP
    v_qid := public.admin_upsert_question(
      NULL,
      (v_row->>'subject_id')::uuid,
      (v_row->>'topic_id')::uuid,
      v_row->>'subtopic',
      v_row->>'question_text',
      NULL,
      v_row->>'explanation',
      COALESCE(v_row->>'difficulty', 'medium'),
      COALESCE(v_row->>'cognitive_level', 'understanding'),
      v_row->>'source_reference',
      COALESCE(v_row->>'status', 'pending_review'),
      v_row->'options'
    );
    v_inserted_count := v_inserted_count + 1;
  END LOOP;

  INSERT INTO public.admin_audit_logs (actor_id, action, entity_type, new_values)
  VALUES (
    v_admin_id,
    'questions_csv_bulk_imported',
    'questions',
    jsonb_build_object('imported_count', v_inserted_count)
  );

  RETURN jsonb_build_object('imported_count', v_inserted_count);
END;
$$;

-- Bulk status update (e.g., bulk approve or publish)
CREATE OR REPLACE FUNCTION public.admin_bulk_update_question_status(
  p_question_ids UUID[],
  p_status TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_updated INT := 0;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'FORBIDDEN' USING ERRCODE = '42501';
  END IF;

  IF p_status NOT IN ('draft', 'pending_review', 'approved', 'published', 'archived') THEN
    RAISE EXCEPTION 'INVALID_QUESTION_STATUS' USING ERRCODE = '23514';
  END IF;

  UPDATE public.questions
  SET
    status = p_status,
    reviewed_by = CASE WHEN p_status IN ('approved', 'published') THEN v_admin_id ELSE reviewed_by END,
    reviewed_at = CASE WHEN p_status IN ('approved', 'published') THEN NOW() ELSE reviewed_at END
  WHERE id = ANY(p_question_ids);

  GET DIAGNOSTICS v_updated = ROW_COUNT;

  INSERT INTO public.admin_audit_logs (actor_id, action, entity_type, new_values)
  VALUES (
    v_admin_id,
    'questions_bulk_status_updated',
    'questions',
    jsonb_build_object('count', v_updated, 'status', p_status)
  );

  RETURN jsonb_build_object('updated_count', v_updated);
END;
$$;

-- Delete eligible draft question (only if draft and unreferenced by tests/attempts)
CREATE OR REPLACE FUNCTION public.admin_delete_draft_question(p_question_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_status TEXT;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'FORBIDDEN' USING ERRCODE = '42501';
  END IF;

  SELECT status INTO v_status FROM public.questions WHERE id = p_question_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'QUESTION_NOT_FOUND' USING ERRCODE = 'P0002';
  END IF;

  IF v_status <> 'draft' THEN
    RAISE EXCEPTION 'ONLY_DRAFT_QUESTIONS_CAN_BE_DELETED' USING ERRCODE = '23514';
  END IF;

  IF EXISTS (SELECT 1 FROM public.test_questions WHERE question_id = p_question_id)
     OR EXISTS (SELECT 1 FROM public.attempt_answers WHERE question_id = p_question_id) THEN
    RAISE EXCEPTION 'QUESTION_REFERENCED_USE_ARCHIVE' USING ERRCODE = '23514';
  END IF;

  DELETE FROM public.questions WHERE id = p_question_id;

  INSERT INTO public.admin_audit_logs (actor_id, action, entity_type, entity_id)
  VALUES (v_admin_id, 'draft_question_deleted', 'questions', p_question_id::text);

  RETURN true;
END;
$$;

-- Create mock test from blueprint & automatically select published questions per subject blueprint
CREATE OR REPLACE FUNCTION public.admin_create_mock_test(
  p_title TEXT,
  p_slug TEXT,
  p_description TEXT DEFAULT NULL,
  p_test_type TEXT DEFAULT 'premium_mock',
  p_duration_minutes INT DEFAULT 180,
  p_publish BOOLEAN DEFAULT false,
  p_question_ids UUID[] DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_test_id UUID;
  v_pos INT := 0;
  v_subject RECORD;
  v_qid UUID;
  v_blueprint JSONB := '{}'::jsonb;
  v_total_q INT := 0;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'FORBIDDEN' USING ERRCODE = '42501';
  END IF;

  IF p_test_type NOT IN ('free_mock', 'premium_mock') THEN
    RAISE EXCEPTION 'INVALID_TEST_TYPE' USING ERRCODE = '23514';
  END IF;

  -- Build official blueprint config from subjects table
  FOR v_subject IN
    SELECT id, slug, name, blueprint_question_count
    FROM public.subjects
    WHERE is_active = true
    ORDER BY display_order
  LOOP
    v_blueprint := v_blueprint || jsonb_build_object(v_subject.slug, v_subject.blueprint_question_count);
    v_total_q := v_total_q + v_subject.blueprint_question_count;
  END LOOP;

  INSERT INTO public.tests (
    title, slug, description, test_type, duration_minutes,
    total_questions, total_marks, blueprint_config, is_published, created_by
  )
  VALUES (
    trim(p_title), lower(trim(p_slug)), p_description, p_test_type, p_duration_minutes,
    v_total_q, v_total_q::numeric, v_blueprint, false, v_admin_id
  )
  RETURNING id INTO v_test_id;

  IF p_question_ids IS NOT NULL AND array_length(p_question_ids, 1) > 0 THEN
    FOR v_qid IN SELECT unnest(p_question_ids)
    LOOP
      v_pos := v_pos + 1;
      INSERT INTO public.test_questions (test_id, question_id, subject_id, position)
      SELECT v_test_id, q.id, q.subject_id, v_pos
      FROM public.questions q
      WHERE q.id = v_qid AND q.status = 'published';
    END LOOP;
  ELSE
    -- Auto-assemble exact blueprint counts from published question bank
    FOR v_subject IN
      SELECT id, name, blueprint_question_count
      FROM public.subjects
      WHERE is_active = true
      ORDER BY display_order
    LOOP
      FOR v_qid IN
        SELECT q.id
        FROM public.questions q
        WHERE q.subject_id = v_subject.id
          AND q.status = 'published'
        ORDER BY random()
        LIMIT v_subject.blueprint_question_count
      LOOP
        v_pos := v_pos + 1;
        INSERT INTO public.test_questions (test_id, question_id, subject_id, position)
        VALUES (v_test_id, v_qid, v_subject.id, v_pos);
      END LOOP;

      IF (SELECT COUNT(*) FROM public.test_questions WHERE test_id = v_test_id AND subject_id = v_subject.id) < v_subject.blueprint_question_count THEN
        RAISE EXCEPTION 'INSUFFICIENT_PUBLISHED_QUESTIONS_FOR_SUBJECT: % requires % published questions.', v_subject.name, v_subject.blueprint_question_count
          USING ERRCODE = '23514';
      END IF;
    END LOOP;
  END IF;

  IF p_publish THEN
    UPDATE public.tests SET is_published = true, published_at = NOW() WHERE id = v_test_id;
  END IF;

  INSERT INTO public.admin_audit_logs (actor_id, action, entity_type, entity_id, new_values)
  VALUES (
    v_admin_id,
    'mock_test_created',
    'tests',
    v_test_id::text,
    jsonb_build_object('title', p_title, 'test_type', p_test_type, 'published', p_publish)
  );

  RETURN v_test_id;
END;
$$;
