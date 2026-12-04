import { EXAM_BLUEPRINT } from './constants';

export interface ScoreSummaryInput {
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  correctMark?: number;
  incorrectPenalty?: number;
}

export interface ScoreSummaryOutput {
  totalQuestions: number;
  attemptedCount: number;
  score: number;
  maxScore: number;
  accuracyPercent: number | null;
}

/**
 * Calculates server-compatible exam score and accuracy.
 * Uses integer-scaled decimal rounding to avoid floating point drift.
 */
export function calculateExamScore(input: ScoreSummaryInput): ScoreSummaryOutput {
  const correctMark = input.correctMark ?? EXAM_BLUEPRINT.correctMark;
  const incorrectPenalty = input.incorrectPenalty ?? EXAM_BLUEPRINT.incorrectPenalty;

  const correct = Math.max(0, Math.floor(input.correctCount));
  const incorrect = Math.max(0, Math.floor(input.incorrectCount));
  const unanswered = Math.max(0, Math.floor(input.unansweredCount));

  const totalQuestions = correct + incorrect + unanswered;
  const attemptedCount = correct + incorrect;
  const rawScore = correct * correctMark - incorrect * incorrectPenalty;
  const score = Math.round(rawScore * 100) / 100;
  const maxScore = Math.round(totalQuestions * correctMark * 100) / 100;
  const accuracyPercent =
    attemptedCount > 0 ? Math.round((correct / attemptedCount) * 10000) / 100 : null;

  return {
    totalQuestions,
    attemptedCount,
    score,
    maxScore,
    accuracyPercent,
  };
}

/** Formats remaining or elapsed seconds as HH:MM:SS. */
export function formatDurationSeconds(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;

  return [hours, minutes, seconds].map((unit) => String(unit).padStart(2, '0')).join(':');
}

/** Formats a numeric NPR amount consistently for Nepalese Rupees. */
export function formatNpr(amount: number): string {
  return `NPR ${new Intl.NumberFormat('en-NP', {
    maximumFractionDigits: 2,
  }).format(amount)}`;
}
