import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { AlertCircle, Clock, FileText, Lock, Play } from 'lucide-react';
import { SeoHead } from '@/components/seo/SeoHead';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/features/auth/AuthContext';
import {
  fetchPublishedMockTests,
  fetchStudentAttempts,
  startExamAttempt,
} from '@/services/exam.service';

export function MockTestsPage() {
  const { profile, isPremium } = useAuth();
  const navigate = useNavigate();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data: tests = [], isLoading } = useQuery({
    queryKey: ['published-mock-tests'],
    queryFn: fetchPublishedMockTests,
  });

  const { data: attemptsPage } = useQuery({
    queryKey: ['student-attempts', 1],
    queryFn: () => fetchStudentAttempts(1, 20),
  });

  const startMutation = useMutation({
    mutationFn: (testId: string) => startExamAttempt(testId),
    onSuccess: (res) => navigate(`/exam/${res.attempt_id}`),
    onError: (err) => setErrorMsg(err instanceof Error ? err.message : 'Unable to start exam.'),
  });

  const freeEligible = !profile?.free_mock_consumed_at;
  const activeMap = new Map(
    (attemptsPage?.items ?? [])
      .filter((a) => a.status === 'in_progress' && a.test_id)
      .map((a) => [a.test_id!, a])
  );

  return (
    <div className="space-y-6">
      <SeoHead
        title="Available Mock Examinations"
        description="Start your free MECEE-BL mock test or access unlimited Premium mock examinations."
        canonicalPath="/dashboard/mock-tests"
        noIndex
      />

      <div>
        <h1 className="text-2xl font-bold text-navy-800">Mock Examinations</h1>
        <p className="mt-1 text-sm text-slate-600">
          Server-timed 200-MCQ examinations with official +1 / -0.25 marking. Free accounts receive
          exactly one lifetime free full mock attempt.
        </p>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {isLoading ? (
        <div className="p-8 text-sm text-slate-500">Loading published mock examinations...</div>
      ) : tests.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-sm text-slate-500">
            No published mock tests found yet.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {tests.map((test) => {
            const isFree = test.test_type === 'free_mock';
            const inProgress = activeMap.get(test.id);
            const canStart = isFree ? freeEligible : isPremium;

            return (
              <Card key={test.id} className="flex flex-col">
                <CardContent className="flex flex-1 flex-col justify-between gap-4 p-6">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone={isFree ? 'teal' : 'primary'}>
                        {isFree ? 'Free Plan (1 Attempt)' : 'Premium Plan'}
                      </Badge>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        {test.duration_minutes} min
                      </span>
                    </div>
                    <h2 className="text-lg font-bold text-navy-800">{test.title}</h2>
                    <p className="text-sm text-slate-600">
                      {test.description ||
                        'Full-length syllabus mock test covering Physics, Chemistry, Botany, Zoology, and Mental Agility.'}
                    </p>
                    <div className="flex items-center gap-3 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <FileText className="h-3.5 w-3.5" />
                        {test.total_questions} MCQs
                      </span>
                      <span>
                        +{test.correct_mark} / -{test.negative_mark}
                      </span>
                    </div>
                  </div>

                  <div className="border-t border-slate-100 pt-4">
                    {inProgress ? (
                      <Link
                        to={`/exam/${inProgress.id}`}
                        className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
                      >
                        <Play className="h-4 w-4" />
                        <span>Resume In-Progress Attempt</span>
                      </Link>
                    ) : canStart ? (
                      <Button
                        className="w-full"
                        isLoading={startMutation.isPending}
                        onClick={() => startMutation.mutate(test.id)}
                      >
                        {isFree ? 'Start Free Mock Test (Uses 1 Attempt)' : 'Start Mock Examination'}
                      </Button>
                    ) : isFree ? (
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-slate-600">
                          Free entitlement already consumed.
                        </span>
                        {profile?.free_mock_attempt_id && (
                          <Link
                            to={`/dashboard/results/${profile.free_mock_attempt_id}`}
                            className="font-semibold text-medical-600 underline"
                          >
                            View Result
                          </Link>
                        )}
                      </div>
                    ) : (
                      <Link
                        to="/dashboard/subscription"
                        className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-medical-600 bg-blue-50 px-4 py-2 text-sm font-semibold text-medical-700 hover:bg-blue-100"
                      >
                        <Lock className="h-4 w-4" />
                        <span>Upgrade to Premium to Unlock</span>
                      </Link>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
