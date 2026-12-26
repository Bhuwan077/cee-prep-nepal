import { requireSupabaseClient } from '@/services/supabaseClient';
import type {
  CognitiveLevel,
  DifficultyLevel,
  OptionLabel,
  Question,
  QuestionStatus,
} from '@/types/domain.types';
import type { ValidatedCsvQuestionRow } from '@/lib/csvImporter';

export interface QuestionFilterParams {
  page?: number;
  pageSize?: number;
  search?: string;
  subjectId?: string;
  topicId?: string;
  difficulty?: DifficultyLevel | '';
  cognitiveLevel?: CognitiveLevel | '';
  status?: QuestionStatus | '';
}

export interface UpsertQuestionInput {
  id?: string;
  subject_id: string;
  topic_id: string;
  subtopic?: string | null;
  question_text: string;
  image_path?: string | null;
  explanation: string;
  difficulty: DifficultyLevel;
  cognitive_level: CognitiveLevel;
  source_reference?: string | null;
  status: QuestionStatus;
  options: Array<{
    option_label: OptionLabel;
    option_text: string;
    is_correct: boolean;
    display_order: number;
  }>;
}

// Supabase returns at most 1000 rows per request, so large reads are paged.
const PAGE_SIZE = 1000;

export async function fetchMatchingQuestionIds(params: QuestionFilterParams): Promise<string[]> {
  const client = requireSupabaseClient();
  const ids: string[] = [];
  for (;;) {
    let query = client.from('questions').select('id', { count: 'exact' }).order('id');

    if (params.subjectId) query = query.eq('subject_id', params.subjectId);
    if (params.topicId) query = query.eq('topic_id', params.topicId);
    if (params.difficulty) query = query.eq('difficulty', params.difficulty);
    if (params.cognitiveLevel) query = query.eq('cognitive_level', params.cognitiveLevel);
    if (params.status) query = query.eq('status', params.status);
    if (params.search?.trim()) {
      query = query.ilike('question_text', `%${params.search.trim()}%`);
    }

    const { data, count, error } = await query.range(ids.length, ids.length + PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as Array<{ id: string }>;
    ids.push(...rows.map((row) => row.id));
    if (rows.length === 0 || ids.length >= (count ?? 0)) return ids;
  }
}

export async function fetchAdminQuestions(params: QuestionFilterParams) {
  const client = requireSupabaseClient();
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(100, Math.max(10, params.pageSize ?? 20));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = client
    .from('questions')
    .select(
      'id, subject_id, topic_id, subtopic, question_text, image_path, explanation, difficulty, cognitive_level, source_reference, status, created_by, reviewed_by, reviewed_at, created_at, updated_at, options:question_options(id, question_id, option_label, option_text, is_correct, display_order), subject:subjects(id, name, slug), topic:topics(id, name, slug)',
      { count: 'exact' }
    )
    .order('created_at', { ascending: false })
    .range(from, to);

  if (params.subjectId) query = query.eq('subject_id', params.subjectId);
  if (params.topicId) query = query.eq('topic_id', params.topicId);
  if (params.difficulty) query = query.eq('difficulty', params.difficulty);
  if (params.cognitiveLevel) query = query.eq('cognitive_level', params.cognitiveLevel);
  if (params.status) query = query.eq('status', params.status);
  if (params.search?.trim()) {
    query = query.ilike('question_text', `%${params.search.trim()}%`);
  }

  const { data, count, error } = await query;
  if (error) throw new Error(error.message);

  const items = ((data ?? []) as unknown[]).map((row) => {
    const r = row as Question & { subject?: Question['subject'] | Question['subject'][]; topic?: Question['topic'] | Question['topic'][] };
    return {
      ...r,
      subject: Array.isArray(r.subject) ? r.subject[0] : r.subject,
      topic: Array.isArray(r.topic) ? r.topic[0] : r.topic,
    } as Question;
  });

  return {
    items,
    totalCount: count ?? 0,
    page,
    pageSize,
  };
}

export async function fetchAdminQuestionById(id: string): Promise<Question | null> {
  const client = requireSupabaseClient();
  const { data, error } = await client
    .from('questions')
    .select(
      'id, subject_id, topic_id, subtopic, question_text, image_path, explanation, difficulty, cognitive_level, source_reference, status, created_by, reviewed_by, reviewed_at, created_at, updated_at, options:question_options(id, question_id, option_label, option_text, is_correct, display_order), subject:subjects(id, name, slug), topic:topics(id, name, slug)'
    )
    .eq('id', id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;

  const r = data as Question & { subject?: Question['subject'] | Question['subject'][]; topic?: Question['topic'] | Question['topic'][] };
  return {
    ...r,
    subject: Array.isArray(r.subject) ? r.subject[0] : r.subject,
    topic: Array.isArray(r.topic) ? r.topic[0] : r.topic,
  } as Question;
}

export async function adminUpsertQuestion(input: UpsertQuestionInput): Promise<string> {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('admin_upsert_question', {
    p_question_id: input.id ?? null,
    p_subject_id: input.subject_id,
    p_topic_id: input.topic_id,
    p_subtopic: input.subtopic ?? null,
    p_question_text: input.question_text,
    p_image_path: input.image_path ?? null,
    p_explanation: input.explanation,
    p_difficulty: input.difficulty,
    p_cognitive_level: input.cognitive_level,
    p_source_reference: input.source_reference ?? null,
    p_status: input.status,
    p_options: input.options,
  });

  if (error) throw new Error(error.message);
  return data as string;
}

export async function adminBulkImportQuestions(rows: ValidatedCsvQuestionRow[]) {
  const client = requireSupabaseClient();
  const payload = rows.map((row) => ({
    subject_id: row.subject_id,
    topic_id: row.topic_id,
    subtopic: row.subtopic,
    question_text: row.question_text,
    explanation: row.explanation,
    difficulty: row.difficulty,
    cognitive_level: row.cognitive_level,
    source_reference: row.source_reference,
    status: row.status,
    options: row.options,
  }));

  const { data, error } = await client.rpc('admin_bulk_import_questions', {
    p_rows: payload,
  });
  if (error) throw new Error(error.message);
  return data as { imported_count: number };
}

export async function adminBulkUpdateQuestionStatus(
  questionIds: string[],
  status: QuestionStatus
) {
  const client = requireSupabaseClient();
  let updated = 0;
  for (let i = 0; i < questionIds.length; i += 500) {
    const { data, error } = await client.rpc('admin_bulk_update_question_status', {
      p_question_ids: questionIds.slice(i, i + 500),
      p_status: status,
    });
    if (error) {
      throw new Error(`${error.message} (${updated} question(s) were updated before this error.)`);
    }
    updated += (data as { updated_count: number }).updated_count;
  }
  return { updated_count: updated };
}

export async function adminDeleteDraftQuestion(questionId: string) {
  const client = requireSupabaseClient();
  const { error } = await client.rpc('admin_delete_draft_question', {
    p_question_id: questionId,
  });
  if (error) throw new Error(error.message);
}

export async function fetchExistingQuestionHashes(): Promise<string[]> {
  const client = requireSupabaseClient();
  const texts: string[] = [];
  for (;;) {
    const { data, count, error } = await client
      .from('questions')
      .select('question_text', { count: 'exact' })
      .order('id')
      .range(texts.length, texts.length + PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as Array<{ question_text: string }>;
    texts.push(...rows.map((row) => row.question_text));
    if (rows.length === 0 || texts.length >= (count ?? 0)) return texts;
  }
}

export async function uploadQuestionImage(file: File): Promise<string> {
  const client = requireSupabaseClient();
  if (file.size > 2 * 1024 * 1024) {
    throw new Error('Question image must be 2 MB or smaller.');
  }
  const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
  const path = `questions/${Date.now()}-${crypto.randomUUID()}.${ext}`;
  const { error } = await client.storage.from('question-assets').upload(path, file, {
    cacheControl: '3600',
    upsert: false,
  });
  if (error) throw new Error(error.message);

  const { data } = client.storage.from('question-assets').getPublicUrl(path);
  return data.publicUrl;
}

export async function adminUpsertTopic(input: {
  id?: string;
  subject_id: string;
  name: string;
  slug: string;
  syllabus_unit?: string;
  display_order: number;
  is_active: boolean;
}) {
  const client = requireSupabaseClient();
  if (input.id) {
    const { error } = await client
      .from('topics')
      .update({
        subject_id: input.subject_id,
        name: input.name.trim(),
        slug: input.slug.trim().toLowerCase(),
        syllabus_unit: input.syllabus_unit?.trim() || null,
        display_order: input.display_order,
        is_active: input.is_active,
      })
      .eq('id', input.id);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await client.from('topics').insert({
      subject_id: input.subject_id,
      name: input.name.trim(),
      slug: input.slug.trim().toLowerCase(),
      syllabus_unit: input.syllabus_unit?.trim() || null,
      display_order: input.display_order,
      is_active: input.is_active,
    });
    if (error) throw new Error(error.message);
  }
}

export async function adminUpdateSubject(
  id: string,
  updates: {
    name: string;
    blueprint_question_count: number;
    blueprint_marks: number;
    description: string | null;
    is_active: boolean;
  }
) {
  const client = requireSupabaseClient();
  const { error } = await client.from('subjects').update(updates).eq('id', id);
  if (error) throw new Error(error.message);
}
