import { requireSupabaseClient } from '@/services/supabaseClient';
import type { DifficultyLevel } from '@/types/domain.types';

export interface TopicAvailability {
  subject_id: string;
  subject_slug: string;
  subject_name: string;
  topic_id: string;
  topic_name: string;
  total_published: number;
  easy_count: number;
  medium_count: number;
  hard_count: number;
}

export interface CreatePracticeInput {
  subjectIds?: string[];
  topicIds?: string[];
  difficulty?: DifficultyLevel | '';
  questionCount: number;
  durationMinutes?: number | null;
  feedbackMode: 'immediate' | 'end';
  weakTopicsOnly?: boolean;
}

export async function fetchPracticeAvailability(): Promise<TopicAvailability[]> {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('get_practice_availability');
  if (error) throw new Error(error.message);
  return (data ?? []) as TopicAvailability[];
}

export async function createPracticeSession(input: CreatePracticeInput): Promise<{
  attempt_id: string;
  question_count: number;
  expires_at: string | null;
}> {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('create_practice_session', {
    p_subject_ids: input.subjectIds && input.subjectIds.length > 0 ? input.subjectIds : null,
    p_topic_ids: input.topicIds && input.topicIds.length > 0 ? input.topicIds : null,
    p_difficulty: input.difficulty || null,
    p_question_count: input.questionCount,
    p_duration_minutes: input.durationMinutes ?? null,
    p_feedback_mode: input.feedbackMode,
    p_weak_topics_only: Boolean(input.weakTopicsOnly),
  });

  if (error) throw new Error(error.message);
  return data as {
    attempt_id: string;
    question_count: number;
    expires_at: string | null;
  };
}
