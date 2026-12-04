import { describe, expect, it } from 'vitest';
import {
  generateCsvTemplateString,
  normalizeQuestionText,
  validateQuestionCsv,
} from '@/lib/csvImporter';
import type { Subject, Topic } from '@/types/domain.types';

const SUBJECTS: Subject[] = [
  {
    id: 'sub-phy',
    slug: 'physics',
    name: 'Physics',
    blueprint_question_count: 50,
    blueprint_marks: 50,
    description: null,
    display_order: 1,
    is_active: true,
  },
];

const TOPICS: Topic[] = [
  {
    id: 'top-mech',
    subject_id: 'sub-phy',
    name: 'Mechanics',
    slug: 'mechanics',
    syllabus_unit: 'Unit 1',
    display_order: 1,
    is_active: true,
  },
];

describe('CSV Question Importer Validator', () => {
  it('validates the generated template CSV cleanly', () => {
    const templateCsv = generateCsvTemplateString();
    const result = validateQuestionCsv(templateCsv, SUBJECTS, TOPICS);

    expect(result.errors).toHaveLength(0);
    expect(result.validRows).toHaveLength(1);
    expect(result.validRows[0]?.options).toHaveLength(4);
    expect(result.validRows[0]?.options.filter((o) => o.is_correct)).toHaveLength(1);
  });

  it('rejects missing required headers before parsing rows', () => {
    const badCsv = 'subject_slug,question_text\nphysics,What is SI unit of force?';
    const result = validateQuestionCsv(badCsv, SUBJECTS, TOPICS);

    expect(result.validRows).toHaveLength(0);
    expect(result.errors[0]?.field).toBe('header');
  });

  it('detects duplicate questions within CSV and against existing database items', () => {
    const csv = [
      'subject_slug,topic_slug,question_text,option_a,option_b,option_c,option_d,correct_option,explanation,difficulty,cognitive_level,status',
      'physics,mechanics,"What is the SI unit of force?",Newton,Joule,Watt,Pascal,A,"Force is measured in Newtons.",easy,recall,pending_review',
      'physics,mechanics,"What is   the SI unit of FORCE?",Newton,Joule,Watt,Pascal,A,"Duplicate test.",easy,recall,pending_review',
      'physics,mechanics,"Existing DB question?",A1,B1,C1,D1,B,"Already exists.",medium,understanding,pending_review',
    ].join('\n');

    const existing = new Set([normalizeQuestionText('Existing DB question?')]);
    const result = validateQuestionCsv(csv, SUBJECTS, TOPICS, existing);

    expect(result.errors.length).toBe(2);
    expect(result.errors.every((e) => e.field === 'question_text')).toBe(true);
  });

  it('blocks publishing/approval when explanation is missing and rejects invalid correct_option', () => {
    const csv = [
      'subject_slug,topic_slug,question_text,option_a,option_b,option_c,option_d,correct_option,explanation,difficulty,cognitive_level,status',
      'physics,mechanics,"Valid question stem?",Opt 1,Opt 2,Opt 3,Opt 4,E,"",medium,understanding,published',
    ].join('\n');

    const result = validateQuestionCsv(csv, SUBJECTS, TOPICS);
    expect(result.validRows).toHaveLength(0);
    expect(result.errors.some((e) => e.field === 'correct_option')).toBe(true);
    expect(result.errors.some((e) => e.field === 'explanation')).toBe(true);
  });

  it('preserves case-sensitive distinction for genetics genotype options', () => {
    const csv = [
      'subject_slug,topic_slug,question_text,option_a,option_b,option_c,option_d,correct_option,explanation,difficulty,cognitive_level,status',
      'physics,mechanics,"Which genotype represents a dihybrid condition?",tt rr,tt Rr,Tt Rr,Tt rr,C,"",easy,recall,pending_review',
    ].join('\n');

    const result = validateQuestionCsv(csv, SUBJECTS, TOPICS);
    expect(result.errors).toHaveLength(0);
    expect(result.validRows).toHaveLength(1);
  });
});
