import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { computeRemainingSeconds } from '@/features/exam/useExamSession';
import { ExamRunnerPage } from '@/pages/exam/ExamRunnerPage';
import * as examService from '@/services/exam.service';

describe('Server-Authoritative Exam Timer Math', () => {
  it('computes exact remaining seconds adjusted for skewed client clock', () => {
    const serverNow = new Date('2026-12-01T10:00:00Z').getTime();
    const clientSkewedNow = new Date('2026-12-01T08:00:00Z').getTime(); // Client clock 2 hours behind
    const serverOffsetMs = serverNow - clientSkewedNow;
    const expiresAt = '2026-12-01T13:00:00Z'; // 3 hours after serverNow = 10800s

    const remaining = computeRemainingSeconds(expiresAt, serverOffsetMs, clientSkewedNow);
    expect(remaining).toBe(10800);
  });

  it('clamps expired timestamps to 0 rather than negative seconds', () => {
    const serverNow = new Date('2026-12-01T14:00:00Z').getTime();
    const expiresAt = '2026-12-01T13:00:00Z';

    expect(computeRemainingSeconds(expiresAt, 0, serverNow)).toBe(0);
  });
});

describe('ExamRunnerPage Interaction & Answer Saving', () => {
  it('loads questions without answer keys, saves selection, and confirms before submit', async () => {
    vi.spyOn(examService, 'getAttemptQuestions').mockResolvedValue({
      attempt: {
        id: 'att-1',
        test_id: 'test-1',
        title: 'MECEE-BL Free Mock #1',
        attempt_mode: 'free_mock',
        practice_config: null,
        status: 'in_progress',
        started_at: new Date().toISOString(),
        expires_at: new Date(Date.now() + 3600_000).toISOString(),
        server_now: new Date().toISOString(),
        total_questions: 1,
      },
      questions: [
        {
          position: 1,
          question_id: 'q-1',
          subject_id: 's-1',
          subject_name: 'Physics',
          subject_slug: 'physics',
          topic_id: 't-1',
          topic_name: 'Mechanics',
          question_text: 'What is the SI unit of work?',
          image_path: null,
          difficulty: 'easy',
          options: [
            { id: 'opt-a', option_label: 'A', option_text: 'Newton', display_order: 1 },
            { id: 'opt-b', option_label: 'B', option_text: 'Joule', display_order: 2 },
            { id: 'opt-c', option_label: 'C', option_text: 'Watt', display_order: 3 },
            { id: 'opt-d', option_label: 'D', option_text: 'Pascal', display_order: 4 },
          ],
        },
      ],
      answers: [],
    });

    const saveSpy = vi
      .spyOn(examService, 'saveAttemptAnswer')
      .mockResolvedValue({ saved: true });
    const submitSpy = vi.spyOn(examService, 'submitExamAttempt').mockResolvedValue({
      attempt_id: 'att-1',
      status: 'submitted',
      score: 1,
      max_score: 1,
      already_submitted: false,
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/exam/att-1']}>
        <Routes>
          <Route path="/exam/:attemptId" element={<ExamRunnerPage />} />
          <Route path="/dashboard/results/:attemptId" element={<div>Result Destination</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText('What is the SI unit of work?')).toBeInTheDocument();

    await user.click(screen.getByLabelText(/Joule/i));
    await user.click(screen.getByRole('button', { name: /^Submit$/i }));

    expect(await screen.findByText(/Confirm Final Submission/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Confirm & Submit/i }));

    await waitFor(() => {
      expect(saveSpy).toHaveBeenCalledWith('att-1', 'q-1', 'opt-b', false);
      expect(submitSpy).toHaveBeenCalledWith('att-1', false);
      expect(screen.getByText('Result Destination')).toBeInTheDocument();
    });
  });
});
