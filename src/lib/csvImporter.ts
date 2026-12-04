import Papa from 'papaparse';
import type {
  CognitiveLevel,
  DifficultyLevel,
  OptionLabel,
  Question,
  QuestionStatus,
  Subject,
  Topic,
} from '@/types/domain.types';

export const REQUIRED_CSV_HEADERS = [
  'subject_slug',
  'topic_slug',
  'question_text',
  'option_a',
  'option_b',
  'option_c',
  'option_d',
  'correct_option',
  'explanation',
  'difficulty',
  'cognitive_level',
] as const;

export const OPTIONAL_CSV_HEADERS = ['subtopic', 'source_reference', 'status'] as const;

export const CSV_TEMPLATE_SAMPLE = [
  [
    'subject_slug',
    'topic_slug',
    'subtopic',
    'question_text',
    'option_a',
    'option_b',
    'option_c',
    'option_d',
    'correct_option',
    'explanation',
    'difficulty',
    'cognitive_level',
    'source_reference',
    'status',
  ],
  [
    'physics',
    'mechanics',
    'Dimensional Analysis',
    'Which physical quantity has the same dimensional formula as angular momentum?',
    'Linear momentum',
    "Planck's constant",
    'Torque',
    'Surface tension',
    'B',
    "Angular momentum (L = mvr) has dimensions [M L^2 T^-1], matching Planck's constant (h = E/nu).",
    'easy',
    'recall',
    'Original MEC-aligned item',
    'pending_review',
  ],
];

export interface ValidatedCsvQuestionRow {
  rowNumber: number;
  subject_id: string;
  topic_id: string;
  subtopic: string | null;
  question_text: string;
  explanation: string;
  difficulty: DifficultyLevel;
  cognitive_level: CognitiveLevel;
  source_reference: string | null;
  status: QuestionStatus;
  options: Array<{
    option_label: OptionLabel;
    option_text: string;
    is_correct: boolean;
    display_order: number;
  }>;
}

export interface CsvValidationError {
  rowNumber: number;
  field: string;
  message: string;
}

export interface CsvValidationResult {
  validRows: ValidatedCsvQuestionRow[];
  errors: CsvValidationError[];
  totalRows: number;
}

const VALID_DIFFICULTIES = new Set<DifficultyLevel>(['easy', 'medium', 'hard']);
const VALID_COGNITIVE = new Set<CognitiveLevel>(['recall', 'understanding', 'application']);
const VALID_OPTIONS = new Set<OptionLabel>(['A', 'B', 'C', 'D']);
const VALID_STATUSES = new Set<QuestionStatus>([
  'draft',
  'pending_review',
  'approved',
  'published',
]);

export function normalizeQuestionText(text: string): string {
  return text.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function validateQuestionCsv(
  csvContent: string,
  subjects: Subject[],
  topics: Topic[],
  existingNormalizedTexts: Set<string> = new Set()
): CsvValidationResult {
  const parsed = Papa.parse<Record<string, string>>(csvContent, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (header) => header.trim().toLowerCase(),
  });

  const errors: CsvValidationError[] = [];
  const validRows: ValidatedCsvQuestionRow[] = [];

  if (parsed.errors.length > 0) {
    for (const parseErr of parsed.errors) {
      errors.push({
        rowNumber: (parseErr.row ?? 0) + 2,
        field: 'csv',
        message: parseErr.message,
      });
    }
  }

  const headers = parsed.meta.fields ?? [];
  const missingHeaders = REQUIRED_CSV_HEADERS.filter((req) => !headers.includes(req));
  if (missingHeaders.length > 0) {
    errors.push({
      rowNumber: 1,
      field: 'header',
      message: `Missing required CSV columns: ${missingHeaders.join(', ')}`,
    });
    return { validRows: [], errors, totalRows: 0 };
  }

  const subjectByKey = new Map<string, Subject>();
  for (const s of subjects) {
    subjectByKey.set(s.slug.toLowerCase(), s);
    subjectByKey.set(s.id.toLowerCase(), s);
  }

  const topicByCompositeKey = new Map<string, Topic>();
  const topicById = new Map<string, Topic>();
  for (const t of topics) {
    topicByCompositeKey.set(`${t.subject_id}:${t.slug.toLowerCase()}`, t);
    topicById.set(t.id.toLowerCase(), t);
  }

  const seenQuestions = new Set<string>(existingNormalizedTexts);

  parsed.data.forEach((rawRow, idx) => {
    const rowNumber = idx + 2;
    const subjectKey = (rawRow.subject_slug ?? '').trim().toLowerCase();
    const topicKey = (rawRow.topic_slug ?? '').trim().toLowerCase();
    const questionText = (rawRow.question_text ?? '').trim();
    const optA = (rawRow.option_a ?? '').trim();
    const optB = (rawRow.option_b ?? '').trim();
    const optC = (rawRow.option_c ?? '').trim();
    const optD = (rawRow.option_d ?? '').trim();
    const correctOpt = (rawRow.correct_option ?? '').trim().toUpperCase() as OptionLabel;
    const explanation = (rawRow.explanation ?? '').trim();
    const difficulty = (rawRow.difficulty ?? '').trim().toLowerCase() as DifficultyLevel;
    const cognitiveLevel = (rawRow.cognitive_level ?? '').trim().toLowerCase() as CognitiveLevel;
    const statusRaw = (rawRow.status ?? 'pending_review').trim().toLowerCase() as QuestionStatus;

    const rowErrors: CsvValidationError[] = [];

    const subject = subjectByKey.get(subjectKey);
    if (!subject) {
      rowErrors.push({
        rowNumber,
        field: 'subject_slug',
        message: `Unknown subject "${rawRow.subject_slug ?? ''}".`,
      });
    }

    let topic: Topic | undefined;
    if (subject) {
      topic =
        topicByCompositeKey.get(`${subject.id}:${topicKey}`) ?? topicById.get(topicKey);
      if (!topic || topic.subject_id !== subject.id) {
        rowErrors.push({
          rowNumber,
          field: 'topic_slug',
          message: `Topic "${rawRow.topic_slug ?? ''}" does not match subject "${subject.slug}".`,
        });
      }
    }

    if (questionText.length < 5) {
      rowErrors.push({
        rowNumber,
        field: 'question_text',
        message: 'Question text must be at least 5 characters.',
      });
    } else {
      const normalized = normalizeQuestionText(questionText);
      if (seenQuestions.has(normalized)) {
        rowErrors.push({
          rowNumber,
          field: 'question_text',
          message: 'Duplicate question detected (matches an existing or earlier CSV row).',
        });
      } else {
        seenQuestions.add(normalized);
      }
    }

    const opts = [optA, optB, optC, optD];
    if (opts.some((o) => o.length === 0)) {
      rowErrors.push({
        rowNumber,
        field: 'options',
        message: 'All four options (option_a, option_b, option_c, option_d) must be non-empty.',
      });
    } else {
      const normalizedOpts = new Set(opts.map((o) => o.replace(/\s+/g, ' ').trim()));
      if (normalizedOpts.size < 4) {
        rowErrors.push({
          rowNumber,
          field: 'options',
          message: 'All four options must be distinct.',
        });
      }
    }

    if (!VALID_OPTIONS.has(correctOpt)) {
      rowErrors.push({
        rowNumber,
        field: 'correct_option',
        message: `correct_option must be A, B, C, or D (got "${rawRow.correct_option ?? ''}").`,
      });
    }

    if (!VALID_DIFFICULTIES.has(difficulty)) {
      rowErrors.push({
        rowNumber,
        field: 'difficulty',
        message: 'difficulty must be easy, medium, or hard.',
      });
    }

    if (!VALID_COGNITIVE.has(cognitiveLevel)) {
      rowErrors.push({
        rowNumber,
        field: 'cognitive_level',
        message: 'cognitive_level must be recall, understanding, or application.',
      });
    }

    const resolvedStatus: QuestionStatus = VALID_STATUSES.has(statusRaw)
      ? statusRaw
      : 'pending_review';
    if (!VALID_STATUSES.has(statusRaw) && (rawRow.status ?? '').trim() !== '') {
      rowErrors.push({
        rowNumber,
        field: 'status',
        message: 'status must be draft, pending_review, approved, or published.',
      });
    }

    if (
      (resolvedStatus === 'approved' || resolvedStatus === 'published') &&
      explanation.length < 5
    ) {
      rowErrors.push({
        rowNumber,
        field: 'explanation',
        message: 'Approved or published questions require an explanation (min 5 chars).',
      });
    }

    if (rowErrors.length > 0) {
      errors.push(...rowErrors);
      return;
    }

    if (subject && topic) {
      validRows.push({
        rowNumber,
        subject_id: subject.id,
        topic_id: topic.id,
        subtopic: (rawRow.subtopic ?? '').trim() || null,
        question_text: questionText,
        explanation,
        difficulty,
        cognitive_level: cognitiveLevel,
        source_reference: (rawRow.source_reference ?? '').trim() || null,
        status: resolvedStatus,
        options: [
          { option_label: 'A', option_text: optA, is_correct: correctOpt === 'A', display_order: 1 },
          { option_label: 'B', option_text: optB, is_correct: correctOpt === 'B', display_order: 2 },
          { option_label: 'C', option_text: optC, is_correct: correctOpt === 'C', display_order: 3 },
          { option_label: 'D', option_text: optD, is_correct: correctOpt === 'D', display_order: 4 },
        ],
      });
    }
  });

  return {
    validRows,
    errors,
    totalRows: parsed.data.length,
  };
}

export function generateCsvTemplateString(): string {
  return Papa.unparse(CSV_TEMPLATE_SAMPLE);
}

export function exportQuestionsToCsv(questions: Question[]): string {
  const rows = questions.map((q) => {
    const sorted = [...(q.options ?? [])].sort((a, b) => a.display_order - b.display_order);
    const correct = sorted.find((o) => o.is_correct)?.option_label ?? '';
    return {
      id: q.id,
      subject_slug: q.subject?.slug ?? q.subject_id,
      topic_slug: q.topic?.slug ?? q.topic_id,
      subtopic: q.subtopic ?? '',
      question_text: q.question_text,
      option_a: sorted[0]?.option_text ?? '',
      option_b: sorted[1]?.option_text ?? '',
      option_c: sorted[2]?.option_text ?? '',
      option_d: sorted[3]?.option_text ?? '',
      correct_option: correct,
      explanation: q.explanation ?? '',
      difficulty: q.difficulty,
      cognitive_level: q.cognitive_level,
      source_reference: q.source_reference ?? '',
      status: q.status,
    };
  });
  return Papa.unparse(rows);
}
