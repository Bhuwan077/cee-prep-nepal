import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { validateQuestionCsv } from '@/lib/csvImporter';
import type { Subject, Topic } from '@/types/domain.types';

const ROOT = path.resolve(import.meta.dirname, '../..');
const SEED_DIR = path.join(ROOT, 'supabase', 'seed', 'neet_physics');
const CHAPTERS_DIR = path.join(SEED_DIR, 'chapters');
const TOPICS_DIR = path.join(SEED_DIR, 'topics');

const PHYSICS_SUBJECTS: Subject[] = [
  {
    id: 'sub-physics',
    slug: 'physics',
    name: 'Physics',
    blueprint_question_count: 50,
    blueprint_marks: 50,
    description: null,
    display_order: 1,
    is_active: true,
  },
];

const PHYSICS_TOPICS: Topic[] = [
  {
    id: 'top-mechanics',
    subject_id: 'sub-physics',
    name: 'Mechanics',
    slug: 'mechanics',
    syllabus_unit: 'Unit 1',
    display_order: 1,
    is_active: true,
  },
  {
    id: 'top-heat-thermo',
    subject_id: 'sub-physics',
    name: 'Heat and Thermodynamics',
    slug: 'heat-thermodynamics',
    syllabus_unit: 'Unit 2',
    display_order: 2,
    is_active: true,
  },
  {
    id: 'top-optics',
    subject_id: 'sub-physics',
    name: 'Geometrical and Physical Optics',
    slug: 'optics',
    syllabus_unit: 'Unit 3',
    display_order: 3,
    is_active: true,
  },
  {
    id: 'top-elec-mag',
    subject_id: 'sub-physics',
    name: 'Current Electricity and Magnetism',
    slug: 'electricity-magnetism',
    syllabus_unit: 'Unit 4',
    display_order: 4,
    is_active: true,
  },
  {
    id: 'top-waves-elec',
    subject_id: 'sub-physics',
    name: 'Sound Waves, Electrostatics and Capacitors',
    slug: 'waves-electrostatics',
    syllabus_unit: 'Unit 5',
    display_order: 5,
    is_active: true,
  },
  {
    id: 'top-modern-nuclear',
    subject_id: 'sub-physics',
    name: 'Modern and Nuclear Physics',
    slug: 'modern-nuclear-physics',
    syllabus_unit: 'Unit 6',
    display_order: 6,
    is_active: true,
  },
  {
    id: 'top-semiconductors',
    subject_id: 'sub-physics',
    name: 'Solid State and Semiconductor Devices',
    slug: 'semiconductors',
    syllabus_unit: 'Unit 7',
    display_order: 7,
    is_active: true,
  },
  {
    id: 'top-particle-universe',
    subject_id: 'sub-physics',
    name: 'Particle Physics, Energy and Universe',
    slug: 'particle-physics-universe',
    syllabus_unit: 'Unit 8',
    display_order: 8,
    is_active: true,
  },
];

describe('NEET Physics Classified CSV Bank Validation', () => {
  it('validates neet_physics_all.csv cleanly with zero errors across all 8 Physics topics', () => {
    const csv = fs.readFileSync(path.join(SEED_DIR, 'neet_physics_all.csv'), 'utf8');
    const result = validateQuestionCsv(csv, PHYSICS_SUBJECTS, PHYSICS_TOPICS);

    expect(result.errors).toEqual([]);
    expect(result.validRows.length).toBe(1286);
    expect(result.validRows.every((r) => r.subject_id === 'sub-physics')).toBe(true);
    expect(result.validRows.every((r) => r.explanation.length >= 5)).toBe(true);
    expect(result.validRows.filter((r) => r.status === 'approved').length).toBe(1283);
    expect(result.validRows.filter((r) => r.status === 'pending_review').length).toBe(3);

    const coveredTopicIds = new Set(result.validRows.map((r) => r.topic_id));
    expect(coveredTopicIds.size).toBe(8);
  });

  it('validates all 8 topic CSVs and all 28 per-chapter CSV files cleanly', () => {
    const topicFiles = fs.readdirSync(TOPICS_DIR).filter((f) => f.endsWith('.csv')).sort();
    expect(topicFiles.length).toBe(8);

    let totalTopicRows = 0;
    for (const file of topicFiles) {
      const csv = fs.readFileSync(path.join(TOPICS_DIR, file), 'utf8');
      const result = validateQuestionCsv(csv, PHYSICS_SUBJECTS, PHYSICS_TOPICS);
      expect(result.errors, `Validation errors in topic file ${file}`).toEqual([]);
      expect(result.validRows.length).toBeGreaterThan(0);
      totalTopicRows += result.validRows.length;
    }
    expect(totalTopicRows).toBe(1286);

    const chapterFiles = fs.readdirSync(CHAPTERS_DIR).filter((f) => f.endsWith('.csv')).sort();
    expect(chapterFiles.length).toBe(28);

    let totalChapterRows = 0;
    for (const file of chapterFiles) {
      const csv = fs.readFileSync(path.join(CHAPTERS_DIR, file), 'utf8');
      const result = validateQuestionCsv(csv, PHYSICS_SUBJECTS, PHYSICS_TOPICS);
      expect(result.errors, `Validation errors in chapter file ${file}`).toEqual([]);
      expect(result.validRows.length).toBeGreaterThan(0);
      totalChapterRows += result.validRows.length;
    }

    expect(totalChapterRows).toBe(1286);
  });
});
