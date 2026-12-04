import { describe, expect, it } from 'vitest';
import { calculateExamScore, formatDurationSeconds, formatNpr } from '@/lib/scoring';

describe('calculateExamScore', () => {
  it('applies official +1 / -0.25 / 0 scoring formula accurately', () => {
    const result = calculateExamScore({
      correctCount: 150,
      incorrectCount: 30,
      unansweredCount: 20,
    });

    expect(result.totalQuestions).toBe(200);
    expect(result.attemptedCount).toBe(180);
    expect(result.score).toBe(142.5);
    expect(result.maxScore).toBe(200);
    expect(result.accuracyPercent).toBe(83.33);
  });

  it('handles zero attempted questions without dividing by zero', () => {
    const result = calculateExamScore({
      correctCount: 0,
      incorrectCount: 0,
      unansweredCount: 200,
    });

    expect(result.score).toBe(0);
    expect(result.accuracyPercent).toBeNull();
  });

  it('supports net negative score when incorrect penalties exceed correct answers', () => {
    const result = calculateExamScore({
      correctCount: 2,
      incorrectCount: 20,
      unansweredCount: 178,
    });

    expect(result.score).toBe(-3);
  });
});

describe('formatDurationSeconds', () => {
  it('formats 180 minutes as 03:00:00 and clamps negatives to zero', () => {
    expect(formatDurationSeconds(10800)).toBe('03:00:00');
    expect(formatDurationSeconds(65)).toBe('00:01:05');
    expect(formatDurationSeconds(-12)).toBe('00:00:00');
  });
});

describe('formatNpr', () => {
  it('formats NPR subscription amounts cleanly', () => {
    expect(formatNpr(0)).toBe('NPR 0');
    expect(formatNpr(200)).toBe('NPR 200');
    expect(formatNpr(1000)).toBe('NPR 1,000');
  });
});
