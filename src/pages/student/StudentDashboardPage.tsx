import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  Award,
  CheckCircle2,
  Clock,
  Crown,
  FileText,
  Play,
  Target,
  TrendingUp,
} from 'lucide-react';
import { SeoHead } from '@/components/seo/SeoHead';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/features/auth/AuthContext';
import {
  fetchPublishedMockTests,
  fetchStudentAttempts,
  startExamAttempt,
} from '@/services/exam.service';
import { fetchStudentAnalytics } from '@/services/analytics.service';
import { formatDurationSeconds } from '@/lib/scoring';
import { useState } from 'react';

export function StudentDashboardPage() {
  const { profile, activeSubscription, isPremium } = useAuth();
  const navigate = useNavigate();
  const [startError, setStartError] = useState<string | null>(null);

  const { data: tests = [], isLoading: loadingTests } = useQuery({
    queryKey: ['published-mock-tests'],
    queryFn: fetchPublishedMockTests,
  });

  const { data: attemptsPage } = useQuery({
    queryKey: ['student-attempts', 1],
    queryFn: () => fetchStudentAttempts(1, 5),
  });

  const { data: analytics } = useQuery({
    queryKey: ['student-analytics'],
    queryFn: fetchStudentAnalytics,
  });

  const startMutation = useMutation({
    mutationFn: (testId: string) => startExamAttempt(testId),
    onSuccess: (res) => {
      navigate(`/exam/${res.attempt_id}`);
    },
    onError: (err) => {
      setStartError(err instanceof Error ? err.message : 'Unable to start exam.');
    },
  });

  const recentAttempts = attemptsPage?.items ?? [];
  const inProgressAttempt = recentAttempts.find((a) => a.status === 'in_progress');
  const summary = analytics?.summary;
  const freeEligible = !profile?.free_mock_consumed_at;

  return (
    <div className="space-y-6">
      <SeoHead
        title="Student Dashboard"
        description="Your CEE Prep Nepal overview, mock eligibility, recent attempts, and subject performance."
        canonicalPath="/dashboard"
        noIndex
      />

      {/* Welcome Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="neutral">{profile?.program?.name ?? 'MBBS'}</Badge>
            {isPremium ? (
              <Badge tone="teal" icon={<Crown className="h-3 w-3" />}>
                Premium Active
              </Badge>
            ) : (
              <Badge tone="primary">Free Membership</Badge>
            )}
          </div>
          <h1 className="text-2xl font-bold text-navy-800">
            Welcome back, {profile?.full_name || 'Candidate'}
          </h1>
          <p className="text-sm text-slate-600">
            {isPremium && activeSubscription
              ? `Premium active until ${new Date(activeSubscription.expires_at).toLocaleDateString()}.`
              : freeEligible
                ? 'Your 1 lifetime free 200-question full mock test attempt is ready.'
                : 'Your free full-length mock test entitlement has been used. Past results remain available.'}
          </p>
        </div>

        {inProgressAttempt ? (
          <Link
            to={`/exam/${inProgressAttempt.id}`}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            <span>Resume In-Progress Exam</span>
          </Link>
        ) : (
          <Link
            to="/dashboard/mock-tests"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-navy-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-900"
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            <span>Browse Mock Tests</span>
          </Link>
        )}
      </div>

      {startError && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {startError}
        </div>
      )}

      {/* Key Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Free Mock Eligibility</span>
              <CheckCircle2 className="h-4 w-4 text-teal-600" aria-hidden="true" />
            </div>
            <p className="mt-2 text-lg font-bold text-navy-800">
              {freeEligible ? 'Available (1 Left)' : 'Consumed'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Best Score</span>
              <Award className="h-4 w-4 text-medical-600" aria-hidden="true" />
            </div>
            <p className="mt-2 text-2xl font-bold text-navy-800">
              {summary?.best_score !== null && summary?.best_score !== undefined
                ? `${summary.best_score}`
                : '—'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Average Score</span>
              <TrendingUp className="h-4 w-4 text-medical-600" aria-hidden="true" />
            </div>
            <p className="mt-2 text-2xl font-bold text-navy-800">
              {summary?.average_score !== null && summary?.average_score !== undefined
                ? `${summary.average_score}`
                : '—'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Overall Accuracy</span>
              <Target className="h-4 w-4 text-teal-600" aria-hidden="true" />
            </div>
            <p className="mt-2 text-2xl font-bold text-navy-800">
              {summary?.overall_accuracy !== null && summary?.overall_accuracy !== undefined
                ? `${summary.overall_accuracy}%`
                : '—'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Available Mock Tests + Practice Recommendations */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Available Mock Examinations</CardTitle>
              <CardDescription>Full-length 200-question simulations (180 minutes).</CardDescription>
            </div>
            <Link to="/dashboard/mock-tests" className="text-xs font-semibold text-medical-600">
              View all
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {loadingTests ? (
              <p className="text-sm text-slate-500">Loading mock tests...</p>
            ) : tests.length === 0 ? (
              <p className="text-sm text-slate-500">
                No published mock examinations are available right now.
              </p>
            ) : (
              tests.slice(0, 4).map((test) => {
                const isFree = test.test_type === 'free_mock';
                const canStart = isFree ? freeEligible : isPremium;
                const activeForThis = inProgressAttempt?.test_id === test.id;

                return (
                  <div
                    key={test.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-navy-800">{test.title}</h3>
                        <Badge tone={isFree ? 'teal' : 'primary'}>
                          {isFree ? 'Free' : 'Premium'}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {test.total_questions} Questions &middot; {test.duration_minutes} min &middot;{' '}
                        +{test.correct_mark} / -{test.negative_mark}
                      </p>
                    </div>
                    {activeForThis ? (
                      <Link
                        to={`/exam/${inProgressAttempt.id}`}
                        className="inline-flex min-h-9 items-center justify-center rounded-lg bg-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white"
                      >
                        Resume Attempt
                      </Link>
                    ) : canStart ? (
                      <Button
                        size="sm"
                        isLoading={startMutation.isPending}
                        onClick={() => startMutation.mutate(test.id)}
                      >
                        Start Test
                      </Button>
                    ) : isFree ? (
                      <Badge tone="neutral">Already Attempted</Badge>
                    ) : (
                      <Link
                        to="/dashboard/subscription"
                        className="text-xs font-semibold text-medical-600 underline"
                      >
                        Unlock with Premium
                      </Link>
                    )}
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <div className="space-y-6 lg:col-span-5">
          {/* Subject Performance / Recommendations */}
          <Card>
            <CardHeader>
              <CardTitle>Subject Performance &amp; Focus Areas</CardTitle>
              <CardDescription>Computed strictly from your submitted attempts.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {!analytics || analytics.subject_stats.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Complete your free mock examination to unlock subject accuracy metrics and topic
                  recommendations.
                </p>
              ) : (
                <>
                  {analytics.subject_stats.map((sub) => (
                    <div key={sub.subject_slug} className="space-y-1 text-xs">
                      <div className="flex justify-between font-medium">
                        <span className="text-slate-700">{sub.subject_name}</span>
                        <span className="text-navy-800">
                          {sub.accuracy_percent !== null ? `${sub.accuracy_percent}%` : 'N/A'}
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-medical-600"
                          style={{ width: `${sub.accuracy_percent ?? 0}%` }}
                        />
                      </div>
                    </div>
                  ))}
                  {analytics.weak_topics.length > 0 && (
                    <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-950">
                      <p className="font-semibold">Recommended Revision Focus:</p>
                      <p className="mt-1">
                        {analytics.weak_topics
                          .slice(0, 3)
                          .map((t) => `${t.topic_name} (${t.accuracy_percent ?? 0}%)`)
                          .join(', ')}
                      </p>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>

          {!isPremium && (
            <Card className="border-navy-200 bg-navy-50/60">
              <CardContent className="space-y-3 p-5">
                <div className="flex items-center gap-2 font-bold text-navy-800">
                  <Crown className="h-5 w-5 text-medical-600" aria-hidden="true" />
                  <span>Unlock Full Premium Practice</span>
                </div>
                <p className="text-xs leading-relaxed text-slate-600">
                  Plans start at NPR 200 for 30 days and include unlimited mock exams, subject &amp;
                  topic practice, custom sessions, and weak-topic drills.
                </p>
                <Link
                  to="/dashboard/subscription"
                  className="inline-flex min-h-9 items-center justify-center rounded-lg bg-navy-800 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-900"
                >
                  View NPR Plans
                </Link>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Recent Attempts */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Recent Attempts</CardTitle>
          <Link to="/dashboard/history" className="text-xs font-semibold text-medical-600">
            Full history
          </Link>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          {recentAttempts.length === 0 ? (
            <div className="p-6 text-sm text-slate-500">No examination attempts recorded yet.</div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                <tr>
                  <th className="px-5 py-3">Session</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Score</th>
                  <th className="px-5 py-3 text-right">Accuracy</th>
                  <th className="px-5 py-3 text-right">Time</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentAttempts.map((attempt) => (
                  <tr key={attempt.id}>
                    <td className="px-5 py-3 font-medium text-navy-800">
                      {attempt.test?.title ?? 'Custom Practice Session'}
                    </td>
                    <td className="px-5 py-3">
                      <Badge
                        tone={attempt.status === 'in_progress' ? 'warning' : 'success'}
                      >
                        {attempt.status.replace('_', ' ')}
                      </Badge>
                    </td>
                    <td className="px-5 py-3 text-right font-semibold">
                      {attempt.status === 'in_progress'
                        ? '—'
                        : `${attempt.score} / ${attempt.max_score}`}
                    </td>
                    <td className="px-5 py-3 text-right">
                      {attempt.accuracy_percent !== null ? `${attempt.accuracy_percent}%` : 'N/A'}
                    </td>
                    <td className="px-5 py-3 text-right text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        {formatDurationSeconds(attempt.time_spent_seconds)}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      {attempt.status === 'in_progress' ? (
                        <Link
                          to={`/exam/${attempt.id}`}
                          className="text-xs font-semibold text-teal-700 underline"
                        >
                          Resume
                        </Link>
                      ) : (
                        <Link
                          to={`/dashboard/results/${attempt.id}`}
                          className="text-xs font-semibold text-medical-600 underline"
                        >
                          Review
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
