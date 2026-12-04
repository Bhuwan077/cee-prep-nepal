import { requireSupabaseClient } from '@/services/supabaseClient';

export interface StudentAnalyticsData {
  summary: {
    total_attempts: number;
    total_questions_attempted: number;
    best_score: number | null;
    average_score: number | null;
    overall_accuracy: number | null;
  };
  subject_stats: Array<{
    subject_name: string;
    subject_slug: string;
    correct_count: number;
    incorrect_count: number;
    unanswered_count: number;
    accuracy_percent: number | null;
  }>;
  weak_topics: Array<{
    topic_id: string;
    topic_name: string;
    subject_name: string;
    correct_count: number;
    incorrect_count: number;
    accuracy_percent: number | null;
  }>;
  recent_trend: Array<{
    attempt_id: string;
    label: string;
    attempt_mode: string;
    score: number;
    max_score: number;
    accuracy_percent: number | null;
    time_spent_seconds: number;
    submitted_at: string;
  }>;
  difficulty_stats: Array<{
    difficulty: 'easy' | 'medium' | 'hard';
    attempted_count: number;
    correct_count: number;
    accuracy_percent: number | null;
  }>;
}

export async function fetchStudentAnalytics(): Promise<StudentAnalyticsData> {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('get_student_analytics');
  if (error) throw new Error(error.message);
  return data as StudentAnalyticsData;
}
