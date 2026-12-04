import { requireSupabaseClient } from '@/services/supabaseClient';
import type {
  Attempt,
  AttemptMode,
  AttemptStatus,
  OptionLabel,
  SubjectBreakdownItem,
  TestRecord,
  TestType,
  TopicBreakdownItem,
} from '@/types/domain.types';

export interface ExamQuestionOption {
  id: string;
  option_label: OptionLabel;
  option_text: string;
  display_order: number;
  is_correct?: boolean;
}

export interface ExamQuestionItem {
  position: number;
  question_id: string;
  subject_id: string;
  subject_name: string;
  subject_slug: string;
  topic_id: string;
  topic_name: string;
  question_text: string;
  image_path: string | null;
  difficulty: 'easy' | 'medium' | 'hard';
  options: ExamQuestionOption[];
}

export interface ExamSessionPayload {
  attempt: {
    id: string;
    test_id: string | null;
    title: string;
    attempt_mode: AttemptMode;
    practice_config: Record<string, unknown> | null;
    status: AttemptStatus;
    started_at: string;
    expires_at: string | null;
    server_now: string;
    total_questions: number;
  };
  questions: ExamQuestionItem[];
  answers: Array<{
    question_id: string;
    selected_option_id: string | null;
    is_marked_for_review: boolean;
  }>;
}

export interface AttemptResultReviewQuestion {
  position: number;
  question_id: string;
  subject_name: string;
  topic_name: string;
  question_text: string;
  image_path: string | null;
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
  selected_option_id: string | null;
  is_correct: boolean | null;
  options: Array<{
    id: string;
    option_label: OptionLabel;
    option_text: string;
    is_correct: boolean;
  }>;
}

export interface AttemptResultsPayload {
  attempt: {
    id: string;
    test_id: string | null;
    title: string;
    attempt_mode: AttemptMode;
    status: AttemptStatus;
    started_at: string;
    submitted_at: string;
    time_spent_seconds: number;
    total_questions: number;
    correct_count: number;
    incorrect_count: number;
    unanswered_count: number;
    score: number;
    max_score: number;
    accuracy_percent: number | null;
    subject_breakdown: SubjectBreakdownItem[];
    topic_breakdown: TopicBreakdownItem[];
  };
  questions: AttemptResultReviewQuestion[];
}

export async function fetchPublishedMockTests(): Promise<TestRecord[]> {
  const client = requireSupabaseClient();
  const { data, error } = await client
    .from('tests')
    .select(
      'id, title, slug, description, test_type, duration_minutes, total_questions, total_marks, correct_mark, negative_mark, blueprint_config, is_published, published_at, created_at'
    )
    .eq('is_published', true)
    .order('test_type', { ascending: true })
    .order('published_at', { ascending: false });

  if (error) throw new Error(error.message);
  return ((data ?? []) as Array<TestRecord & { total_marks: string | number; correct_mark: string | number; negative_mark: string | number }>).map(
    (t) => ({
      ...t,
      total_marks: Number(t.total_marks),
      correct_mark: Number(t.correct_mark),
      negative_mark: Number(t.negative_mark),
    })
  );
}

export async function fetchStudentAttempts(page = 1, pageSize = 15) {
  const client = requireSupabaseClient();
  const from = (Math.max(1, page) - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data, count, error } = await client
    .from('attempts')
    .select(
      'id, user_id, test_id, attempt_mode, practice_config, status, started_at, expires_at, submitted_at, time_spent_seconds, total_questions, correct_count, incorrect_count, unanswered_count, score, max_score, accuracy_percent, subject_breakdown, topic_breakdown, is_free_entitlement_attempt, created_at, test:tests(id, title, test_type)',
      { count: 'exact' }
    )
    .order('created_at', { ascending: false })
    .range(from, to);

  if (error) throw new Error(error.message);
  const items = ((data ?? []) as unknown[]).map((row) => {
    const r = row as Attempt & { test?: Attempt['test'] | Attempt['test'][] };
    return {
      ...r,
      score: Number(r.score),
      max_score: Number(r.max_score),
      accuracy_percent: r.accuracy_percent === null ? null : Number(r.accuracy_percent),
      test: Array.isArray(r.test) ? r.test[0] : r.test,
    } as Attempt;
  });

  return {
    items,
    totalCount: count ?? 0,
  };
}

export async function startExamAttempt(testId: string): Promise<{
  attempt_id: string;
  resumed: boolean;
  expires_at: string | null;
}> {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('start_exam_attempt', {
    p_test_id: testId,
  });
  if (error) throw new Error(error.message);
  return data as { attempt_id: string; resumed: boolean; expires_at: string | null };
}

export async function getAttemptQuestions(attemptId: string): Promise<ExamSessionPayload> {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('get_attempt_questions', {
    p_attempt_id: attemptId,
  });
  if (error) throw new Error(error.message);
  return data as ExamSessionPayload;
}

export async function saveAttemptAnswer(
  attemptId: string,
  questionId: string,
  selectedOptionId: string | null,
  isMarkedForReview: boolean
): Promise<{ saved: boolean; expired?: boolean; status?: string }> {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('save_attempt_answer', {
    p_attempt_id: attemptId,
    p_question_id: questionId,
    p_selected_option_id: selectedOptionId,
    p_is_marked_for_review: isMarkedForReview,
  });
  if (error) throw new Error(error.message);
  return data as { saved: boolean; expired?: boolean; status?: string };
}

export async function submitExamAttempt(attemptId: string, isAuto = false) {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('submit_exam_attempt', {
    p_attempt_id: attemptId,
    p_is_auto: isAuto,
  });
  if (error) throw new Error(error.message);
  return data as {
    attempt_id: string;
    status: AttemptStatus;
    score: number;
    max_score: number;
    already_submitted: boolean;
  };
}

export async function getAttemptResults(attemptId: string): Promise<AttemptResultsPayload> {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('get_attempt_results', {
    p_attempt_id: attemptId,
  });
  if (error) throw new Error(error.message);
  const payload = data as AttemptResultsPayload;
  return {
    ...payload,
    attempt: {
      ...payload.attempt,
      score: Number(payload.attempt.score),
      max_score: Number(payload.attempt.max_score),
      accuracy_percent:
        payload.attempt.accuracy_percent === null
          ? null
          : Number(payload.attempt.accuracy_percent),
    },
  };
}

export async function checkPracticeQuestionFeedback(
  attemptId: string,
  questionId: string,
  selectedOptionId: string
): Promise<{
  correct_option_id: string;
  is_correct: boolean;
  explanation: string;
}> {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('check_practice_question_feedback', {
    p_attempt_id: attemptId,
    p_question_id: questionId,
    p_selected_option_id: selectedOptionId,
  });
  if (error) throw new Error(error.message);
  return data as {
    correct_option_id: string;
    is_correct: boolean;
    explanation: string;
  };
}

export async function adminFetchTests(): Promise<TestRecord[]> {
  const client = requireSupabaseClient();
  const { data, error } = await client
    .from('tests')
    .select(
      'id, title, slug, description, test_type, duration_minutes, total_questions, total_marks, correct_mark, negative_mark, blueprint_config, is_published, published_at, created_at'
    )
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as TestRecord[];
}

export async function adminCreateMockTest(input: {
  title: string;
  slug: string;
  description?: string;
  testType: TestType;
  durationMinutes: number;
  publish: boolean;
}): Promise<string> {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('admin_create_mock_test', {
    p_title: input.title,
    p_slug: input.slug,
    p_description: input.description ?? null,
    p_test_type: input.testType,
    p_duration_minutes: input.durationMinutes,
    p_publish: input.publish,
    p_question_ids: null,
  });
  if (error) throw new Error(error.message);
  return data as string;
}

export async function adminToggleTestPublish(testId: string, isPublished: boolean) {
  const client = requireSupabaseClient();
  const { error } = await client
    .from('tests')
    .update({
      is_published: isPublished,
      published_at: isPublished ? new Date().toISOString() : null,
    })
    .eq('id', testId);
  if (error) throw new Error(error.message);
}
