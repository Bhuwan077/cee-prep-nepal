import { requireSupabaseClient } from '@/services/supabaseClient';
import type { Plan, Subject, Topic } from '@/types/domain.types';

export async function fetchSubjects(): Promise<Subject[]> {
  const client = requireSupabaseClient();
  const { data, error } = await client
    .from('subjects')
    .select('id, slug, name, blueprint_question_count, blueprint_marks, description, display_order, is_active')
    .order('display_order', { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as Subject[];
}

export async function fetchTopics(subjectId?: string): Promise<Topic[]> {
  const client = requireSupabaseClient();
  let query = client
    .from('topics')
    .select('id, subject_id, name, slug, syllabus_unit, display_order, is_active')
    .order('display_order', { ascending: true });

  if (subjectId) {
    query = query.eq('subject_id', subjectId);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []) as Topic[];
}

export async function fetchActivePlans(): Promise<Plan[]> {
  const client = requireSupabaseClient();
  const { data, error } = await client
    .from('plans')
    .select('id, code, name, description, price_npr, duration_days, features, is_active, display_order')
    .eq('is_active', true)
    .order('display_order', { ascending: true });

  if (error) throw new Error(error.message);
  return ((data ?? []) as Array<Plan & { price_npr: string | number }>).map((row) => ({
    ...row,
    price_npr: Number(row.price_npr),
    features: Array.isArray(row.features) ? row.features : [],
  }));
}
