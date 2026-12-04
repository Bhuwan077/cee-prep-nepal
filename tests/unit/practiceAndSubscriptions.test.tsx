import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import * as AuthModule from '@/features/auth/AuthContext';
import * as practiceService from '@/services/practice.service';
import * as analyticsService from '@/services/analytics.service';
import * as examService from '@/services/exam.service';
import * as catalogService from '@/services/catalog.service';
import * as paymentService from '@/services/payment.service';
import { PracticeCentrePage } from '@/pages/student/PracticeCentrePage';
import { MockTestsPage } from '@/pages/student/MockTestsPage';
import { ResultDetailPage } from '@/pages/student/ResultDetailPage';
import { SubscriptionPage } from '@/pages/student/SubscriptionPage';

function renderWithQuery(ui: React.ReactNode) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

describe('Premium Practice & Free Access UI Enforcement', () => {
  it('blocks free users from accessing custom practice builder', async () => {
    vi.spyOn(AuthModule, 'useAuth').mockReturnValue({
      isConfigured: true,
      isLoading: false,
      session: { access_token: 'tok' } as never,
      user: { id: 'u1', email: 's@example.com', email_confirmed_at: '2026-01-01' } as never,
      profile: {
        id: 'u1',
        full_name: 'Student',
        email: 's@example.com',
        target_program_id: 'p1',
        role: 'student',
        is_suspended: false,
        suspended_reason: null,
        free_mock_consumed_at: null,
        free_mock_attempt_id: null,
        created_at: '2026-01-01',
        updated_at: '2026-01-01',
      },
      activeSubscription: null,
      isAdmin: false,
      isPremium: false,
      isEmailVerified: true,
      authError: null,
      refreshProfile: vi.fn(),
      signOut: vi.fn(),
    });
    vi.spyOn(practiceService, 'fetchPracticeAvailability').mockResolvedValue([]);

    renderWithQuery(
      <MemoryRouter initialEntries={['/dashboard/practice']}>
        <Routes>
          <Route path="/dashboard/practice" element={<PracticeCentrePage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(
      await screen.findByText(/Upgrade to Premium for Unlimited Practice/i)
    ).toBeInTheDocument();
  });

  it('unlocks custom practice builder for active Premium subscribers', async () => {
    vi.spyOn(AuthModule, 'useAuth').mockReturnValue({
      isConfigured: true,
      isLoading: false,
      session: { access_token: 'tok' } as never,
      user: { id: 'u2', email: 'prem@example.com', email_confirmed_at: '2026-01-01' } as never,
      profile: {
        id: 'u2',
        full_name: 'Premium Student',
        email: 'prem@example.com',
        target_program_id: 'p1',
        role: 'student',
        is_suspended: false,
        suspended_reason: null,
        free_mock_consumed_at: '2026-01-02',
        free_mock_attempt_id: 'att-free',
        created_at: '2026-01-01',
        updated_at: '2026-01-01',
      },
      activeSubscription: {
        id: 'sub-1',
        user_id: 'u2',
        plan_id: 'plan-1',
        payment_id: 'pay-1',
        source: 'payment',
        status: 'active',
        starts_at: '2026-01-01',
        expires_at: '2027-01-01',
        revoked_at: null,
        revoke_reason: null,
        created_at: '2026-01-01',
      },
      isAdmin: false,
      isPremium: true,
      isEmailVerified: true,
      authError: null,
      refreshProfile: vi.fn(),
      signOut: vi.fn(),
    });
    vi.spyOn(practiceService, 'fetchPracticeAvailability').mockResolvedValue([
      {
        subject_id: 'sub-phy',
        subject_slug: 'physics',
        subject_name: 'Physics',
        topic_id: 'top-1',
        topic_name: 'Mechanics',
        total_published: 12,
        easy_count: 4,
        medium_count: 5,
        hard_count: 3,
      },
    ]);
    vi.spyOn(analyticsService, 'fetchStudentAnalytics').mockResolvedValue({
      summary: {
        total_attempts: 1,
        total_questions_attempted: 10,
        best_score: 8,
        average_score: 8,
        overall_accuracy: 80,
      },
      subject_stats: [],
      weak_topics: [],
      recent_trend: [],
      difficulty_stats: [],
    });

    renderWithQuery(
      <MemoryRouter initialEntries={['/dashboard/practice/physics']}>
        <Routes>
          <Route path="/dashboard/practice/:subjectSlug" element={<PracticeCentrePage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText(/Custom Practice Session Builder/i)).toBeInTheDocument();
    expect(await screen.findByText(/Mechanics/i)).toBeInTheDocument();
  });

  it('marks free mock as already consumed when free_mock_consumed_at is set', async () => {
    vi.spyOn(AuthModule, 'useAuth').mockReturnValue({
      isConfigured: true,
      isLoading: false,
      session: { access_token: 'tok' } as never,
      user: { id: 'u1', email: 's@example.com', email_confirmed_at: '2026-01-01' } as never,
      profile: {
        id: 'u1',
        full_name: 'Student',
        email: 's@example.com',
        target_program_id: 'p1',
        role: 'student',
        is_suspended: false,
        suspended_reason: null,
        free_mock_consumed_at: '2026-12-01T00:00:00Z',
        free_mock_attempt_id: 'att-free-1',
        created_at: '2026-01-01',
        updated_at: '2026-01-01',
      },
      activeSubscription: null,
      isAdmin: false,
      isPremium: false,
      isEmailVerified: true,
      authError: null,
      refreshProfile: vi.fn(),
      signOut: vi.fn(),
    });
    vi.spyOn(examService, 'fetchPublishedMockTests').mockResolvedValue([
      {
        id: 't-free',
        title: 'MECEE-BL Free Full Mock #1',
        slug: 'free-mock-1',
        description: null,
        test_type: 'free_mock',
        duration_minutes: 180,
        total_questions: 200,
        total_marks: 200,
        correct_mark: 1,
        negative_mark: 0.25,
        blueprint_config: {},
        is_published: true,
        published_at: '2026-12-01',
        created_at: '2026-12-01',
      },
    ]);
    vi.spyOn(examService, 'fetchStudentAttempts').mockResolvedValue({ items: [], totalCount: 0 });

    renderWithQuery(
      <MemoryRouter initialEntries={['/dashboard/mock-tests']}>
        <Routes>
          <Route path="/dashboard/mock-tests" element={<MockTestsPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText(/Free entitlement already consumed\./i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /View Result/i })).toHaveAttribute(
      'href',
      '/dashboard/results/att-free-1'
    );
  });

  it('displays N/A accuracy cleanly on ResultDetailPage when 0 questions were attempted', async () => {
    vi.spyOn(examService, 'getAttemptResults').mockResolvedValue({
      attempt: {
        id: 'att-0',
        test_id: 't-free',
        title: 'MECEE-BL Free Mock #1',
        attempt_mode: 'free_mock',
        status: 'submitted',
        started_at: '2026-12-01T00:00:00Z',
        submitted_at: '2026-12-01T00:10:00Z',
        time_spent_seconds: 600,
        total_questions: 200,
        correct_count: 0,
        incorrect_count: 0,
        unanswered_count: 200,
        score: 0,
        max_score: 200,
        accuracy_percent: null,
        subject_breakdown: [],
        topic_breakdown: [],
      },
      questions: [],
    });

    renderWithQuery(
      <MemoryRouter initialEntries={['/dashboard/results/att-0']}>
        <Routes>
          <Route path="/dashboard/results/:attemptId" element={<ResultDetailPage />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText('0 / 200')).toBeInTheDocument();
    expect(screen.getByText('N/A')).toBeInTheDocument();
  });

  it('displays eSewa and Khalti QR codes and name/email instruction on SubscriptionPage checkout', async () => {
    vi.spyOn(AuthModule, 'useAuth').mockReturnValue({
      isConfigured: true,
      isLoading: false,
      session: { access_token: 'tok' } as never,
      user: { id: 'u1', email: 'sita@example.com', email_confirmed_at: '2026-01-01' } as never,
      profile: {
        id: 'u1',
        full_name: 'Sita Adhikari',
        email: 'sita@example.com',
        target_program_id: 'p1',
        role: 'student',
        is_suspended: false,
        suspended_reason: null,
        free_mock_consumed_at: null,
        free_mock_attempt_id: null,
        created_at: '2026-01-01',
        updated_at: '2026-01-01',
      },
      activeSubscription: null,
      isAdmin: false,
      isPremium: false,
      isEmailVerified: true,
      authError: null,
      refreshProfile: vi.fn(),
      signOut: vi.fn(),
    });
    vi.spyOn(catalogService, 'fetchActivePlans').mockResolvedValue([
      {
        id: 'plan-1',
        code: 'monthly',
        name: 'Monthly Premium',
        description: '30 days access',
        price_npr: 200,
        duration_days: 30,
        features: ['Unlimited mocks'],
        is_active: true,
        display_order: 1,
      },
    ]);
    vi.spyOn(paymentService, 'fetchBankTransferInstructions').mockResolvedValue(
      paymentService.DEFAULT_PAYMENT_INSTRUCTIONS
    );
    vi.spyOn(paymentService, 'fetchStudentPayments').mockResolvedValue([]);
    vi.spyOn(paymentService, 'fetchStudentSubscriptions').mockResolvedValue([]);
    vi.spyOn(paymentService, 'createManualPaymentOrder').mockResolvedValue({
      payment_id: 'pay-1',
      merchant_reference: 'CEE-TEST-123',
      amount_npr: 200,
      plan_name: 'Monthly Premium',
      duration_days: 30,
      provider: 'esewa_qr',
    });

    const user = userEvent.setup();
    renderWithQuery(
      <MemoryRouter initialEntries={['/dashboard/subscription']}>
        <Routes>
          <Route path="/dashboard/subscription" element={<SubscriptionPage />} />
        </Routes>
      </MemoryRouter>
    );

    const esewaBtn = await screen.findByRole('button', { name: /eSewa QR/i });
    await user.click(esewaBtn);

    expect(await screen.findByText(/Bhuwan Adhikari/i)).toBeInTheDocument();
    expect(screen.getByText('9847685900')).toBeInTheDocument();
    expect(screen.getByText(/Important Payment Details Note:/i)).toBeInTheDocument();
    expect(
      screen.getAllByText(/write your Full Name and Registered Email ID/i).length
    ).toBeGreaterThanOrEqual(2);
    expect(screen.getByAltText(/eSewa QR payment code/i)).toHaveAttribute(
      'src',
      '/payments/esewa-qr.jpg'
    );

    const khaltiTab = screen.getAllByRole('button', { name: /Khalti QR/i })[1]!;
    await user.click(khaltiTab);
    expect(screen.getByAltText(/Khalti by IME QR payment code/i)).toHaveAttribute(
      'src',
      '/payments/khalti-qr.jpg'
    );
  });
});
