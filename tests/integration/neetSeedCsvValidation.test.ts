import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateQuestionCsv } from '@/lib/csvImporter';
import type { Subject, Topic } from '@/types/domain.types';

const ROOT = path.resolve(import.meta.dirname, '../..');
const SEED_DIR = path.join(ROOT, 'supabase', 'seed', 'neet_biology');
const TOPICS_DIR = path.join(SEED_DIR, 'topics');

const BIOLOGY_SUBJECTS: Subject[] = [
  {
    id: 'sub-botany',
    slug: 'botany',
    name: 'Botany',
    blueprint_question_count: 40,
    blueprint_marks: 40,
    description: null,
    display_order: 3,
    is_active: true,
  },
  {
    id: 'sub-zoology',
    slug: 'zoology',
    name: 'Zoology',
    blueprint_question_count: 40,
    blueprint_marks: 40,
    description: null,
    display_order: 4,
    is_active: true,
  },
];

const BIOLOGY_TOPICS: Topic[] = [
  {
    id: 'top-plant-diversity',
    subject_id: 'sub-botany',
    name: 'Basic Components of Life and Plant Diversity',
    slug: 'plant-diversity',
    syllabus_unit: 'Unit 1',
    display_order: 1,
    is_active: true,
  },
  {
    id: 'top-ecology-environment',
    subject_id: 'sub-botany',
    name: 'Ecology and Environment',
    slug: 'ecology-environment',
    syllabus_unit: 'Unit 2',
    display_order: 2,
    is_active: true,
  },
  {
    id: 'top-cell-biology-genetics',
    subject_id: 'sub-botany',
    name: 'Cell Biology and Genetics',
    slug: 'cell-biology-genetics',
    syllabus_unit: 'Unit 3',
    display_order: 3,
    is_active: true,
  },
  {
    id: 'top-plant-anatomy-physiology',
    subject_id: 'sub-botany',
    name: 'Plant Anatomy and Physiology',
    slug: 'plant-anatomy-physiology',
    syllabus_unit: 'Unit 4',
    display_order: 4,
    is_active: true,
  },
  {
    id: 'top-applied-botany',
    subject_id: 'sub-botany',
    name: 'Developmental and Applied Botany',
    slug: 'applied-botany',
    syllabus_unit: 'Unit 5',
    display_order: 5,
    is_active: true,
  },
  {
    id: 'top-origin-evolution',
    subject_id: 'sub-zoology',
    name: 'Origin and Evolution of Life',
    slug: 'origin-evolution',
    syllabus_unit: 'Unit 1',
    display_order: 1,
    is_active: true,
  },
  {
    id: 'top-animal-classification',
    subject_id: 'sub-zoology',
    name: 'Animal Diversity and Classification',
    slug: 'animal-classification',
    syllabus_unit: 'Unit 2',
    display_order: 2,
    is_active: true,
  },
  {
    id: 'top-selected-organisms',
    subject_id: 'sub-zoology',
    name: 'Study of Selected Organisms (Plasmodium, Earthworm, Frog)',
    slug: 'selected-organisms',
    syllabus_unit: 'Unit 3',
    display_order: 3,
    is_active: true,
  },
  {
    id: 'top-animal-tissues',
    subject_id: 'sub-zoology',
    name: 'Animal Tissues',
    slug: 'animal-tissues',
    syllabus_unit: 'Unit 4',
    display_order: 4,
    is_active: true,
  },
  {
    id: 'top-human-biology-diseases',
    subject_id: 'sub-zoology',
    name: 'Human Biology, Physiology and Diseases',
    slug: 'human-biology-diseases',
    syllabus_unit: 'Unit 5',
    display_order: 5,
    is_active: true,
  },
  {
    id: 'top-applied-zoology',
    subject_id: 'sub-zoology',
    name: 'Adaptation, Animal Behavior and Applied Zoology',
    slug: 'applied-zoology',
    syllabus_unit: 'Unit 6',
    display_order: 6,
    is_active: true,
  },
];

describe('NEET Biology Classified CSV Bank Validation', () => {
  it('validates neet_biology_all.csv cleanly with zero errors', () => {
    const csv = fs.readFileSync(path.join(SEED_DIR, 'neet_biology_all.csv'), 'utf8');
    const result = validateQuestionCsv(csv, BIOLOGY_SUBJECTS, BIOLOGY_TOPICS);

    expect(result.errors).toEqual([]);
    expect(result.validRows.length).toBe(2586);
    expect(result.validRows.every((r) => r.status === 'pending_review')).toBe(true);
    expect(result.validRows.every((r) => r.options.filter((o) => o.is_correct).length === 1)).toBe(true);
  });

  it('validates subject CSVs (botany & zoology) matching exact combined count', () => {
    const botCsv = fs.readFileSync(path.join(SEED_DIR, 'neet_biology_botany.csv'), 'utf8');
    const zooCsv = fs.readFileSync(path.join(SEED_DIR, 'neet_biology_zoology.csv'), 'utf8');

    const botResult = validateQuestionCsv(botCsv, BIOLOGY_SUBJECTS, BIOLOGY_TOPICS);
    const zooResult = validateQuestionCsv(zooCsv, BIOLOGY_SUBJECTS, BIOLOGY_TOPICS);

    expect(botResult.errors).toEqual([]);
    expect(zooResult.errors).toEqual([]);
    expect(botResult.validRows.every((r) => r.subject_id === 'sub-botany')).toBe(true);
    expect(zooResult.validRows.every((r) => r.subject_id === 'sub-zoology')).toBe(true);
    expect(botResult.validRows.length + zooResult.validRows.length).toBe(2586);
  });

  it('validates every per-topic CSV file cleanly and covers all 11 Biology topics', () => {
    const files = fs.readdirSync(TOPICS_DIR).filter((f) => f.endsWith('.csv')).sort();
    expect(files.length).toBe(11);

    let totalTopicRows = 0;
    for (const file of files) {
      const [subjectSlug, topicPart] = file.replace('.csv', '').split('__');
      const expectedSubjectId = subjectSlug === 'botany' ? 'sub-botany' : 'sub-zoology';
      const expectedTopic = BIOLOGY_TOPICS.find(
        (t) => t.subject_id === expectedSubjectId && t.slug === topicPart
      );
      expect(expectedTopic).toBeDefined();

      const csv = fs.readFileSync(path.join(TOPICS_DIR, file), 'utf8');
      const result = validateQuestionCsv(csv, BIOLOGY_SUBJECTS, BIOLOGY_TOPICS);

      expect(result.errors, `Validation errors in ${file}`).toEqual([]);
      expect(result.validRows.length).toBeGreaterThan(0);
      expect(
        result.validRows.every((r) => r.topic_id === expectedTopic?.id && r.subject_id === expectedSubjectId)
      ).toBe(true);
      totalTopicRows += result.validRows.length;
    }

    expect(totalTopicRows).toBe(2586);
  });
});
