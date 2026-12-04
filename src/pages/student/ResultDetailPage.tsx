import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, ArrowLeft, CheckCircle2, MinusCircle, XCircle } from 'lucide-react';
import { SeoHead } from '@/components/seo/SeoHead';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { MathText } from '@/components/ui/MathText';
import { getAttemptResults } from '@/services/exam.service';
import { formatDurationSeconds } from '@/lib/scoring';
import { cn } from '@/lib/cn';

type ReviewFilter = 'all' | 'incorrect' | 'unanswered' | 'correct';

export function ResultDetailPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const [filter, setFilter] = useState<ReviewFilter>('all');

  const { data, isLoading, error } = useQuery({
    queryKey: ['attempt-results', attemptId],
    queryFn: () => getAttemptResults(attemptId!),
    enabled: Boolean(attemptId),
  });

  if (isLoading) {
    return <div className="p-8 text-sm text-slate-500">Calculating &amp; loading results...</div>;
  }

  if (error || !data) {
    return (
      <Card className="mx-auto max-w-lg">
        <CardContent className="space-y-3 p-8 text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-red-600" />
          <h1 className="text-xl font-bold text-navy-800">Result Unavailable</h1>
          <p className="text-sm text-slate-600">
            {error instanceof Error ? error.message : 'Unable to load results.'}
          </p>
          <Link to="/dashboard/history" className="text-sm font-semibold text-medical-600 underline">
            Return to History
          </Link>
        </CardContent>
      </Card>
    );
  }

  const { attempt, questions } = data;
  const filteredQuestions = questions.filter((q) => {
    if (filter === 'correct') return q.selected_option_id !== null && q.is_correct === true;
    if (filter === 'incorrect') return q.selected_option_id !== null && q.is_correct === false;
    if (filter === 'unanswered') return q.selected_option_id === null;
    return true;
  });

  return (
    <div className="space-y-6">
      <SeoHead
        title={`${attempt.title} — Results`}
        description="Detailed score report, subject performance, and answer explanations."
        canonicalPath={`/dashboard/results/${attemptId ?? ''}`}
        noIndex
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/dashboard/history"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-medical-600 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Attempt History</span>
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-navy-800">{attempt.title}</h1>
          <p className="text-xs text-slate-500">
            Submitted {new Date(attempt.submitted_at).toLocaleString()} &middot; Time consumed:{' '}
            {formatDurationSeconds(attempt.time_spent_seconds)}
          </p>
        </div>
        <Badge tone="teal">{attempt.status.replace('_', ' ')}</Badge>
      </div>

      {/* Top Score Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card className="border-navy-200 bg-navy-800 text-white">
          <CardContent className="p-5">
            <p className="text-xs font-medium text-slate-200">Practice Score</p>
            <p className="mt-1 text-2xl font-extrabold">
              {attempt.score} / {attempt.max_score}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-slate-500">Correct (+1)</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">{attempt.correct_count}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-slate-500">Incorrect (-0.25)</p>
            <p className="mt-1 text-2xl font-bold text-red-600">{attempt.incorrect_count}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-slate-500">Unanswered (0)</p>
            <p className="mt-1 text-2xl font-bold text-slate-700">{attempt.unanswered_count}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs font-medium text-slate-500">Accuracy</p>
            <p className="mt-1 text-2xl font-bold text-navy-800">
              {attempt.accuracy_percent !== null ? `${attempt.accuracy_percent}%` : 'N/A'}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs text-navy-900">
        Note: This practice score is calculated for CEE Prep Nepal mock performance only and does
        not represent an official MEC percentile, rank, or admission result.
      </div>

      {/* Subject & Topic Breakdown */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Subject-Wise Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-3">Subject</th>
                  <th className="px-4 py-3 text-right">Correct</th>
                  <th className="px-4 py-3 text-right">Wrong</th>
                  <th className="px-4 py-3 text-right">Score</th>
                  <th className="px-4 py-3 text-right">Accuracy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attempt.subject_breakdown.map((sub) => (
                  <tr key={sub.subject_id}>
                    <td className="px-4 py-3 font-medium text-navy-800">{sub.subject_name}</td>
                    <td className="px-4 py-3 text-right text-emerald-700">{sub.correct_count}</td>
                    <td className="px-4 py-3 text-right text-red-600">{sub.incorrect_count}</td>
                    <td className="px-4 py-3 text-right font-semibold">
                      {sub.score} / {sub.max_score}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {sub.accuracy_percent !== null ? `${sub.accuracy_percent}%` : 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Topic-Wise Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="max-h-80 overflow-y-auto p-0">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-3">Topic</th>
                  <th className="px-4 py-3 text-right">Right / Total</th>
                  <th className="px-4 py-3 text-right">Accuracy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attempt.topic_breakdown.map((top) => (
                  <tr key={top.topic_id}>
                    <td className="px-4 py-2.5">
                      <p className="font-medium text-slate-800">{top.topic_name}</p>
                      <p className="text-xs text-slate-500">{top.subject_name}</p>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {top.correct_count} / {top.total_questions}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold">
                      {top.accuracy_percent !== null ? `${top.accuracy_percent}%` : 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>

      {/* Question-by-Question Review */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-navy-800">Question Review &amp; Explanations</h2>
          <div className="flex flex-wrap gap-2 text-xs">
            {(['all', 'incorrect', 'unanswered', 'correct'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={cn(
                  'rounded-lg border px-3 py-1.5 font-semibold capitalize cursor-pointer',
                  filter === tab
                    ? 'border-navy-800 bg-navy-800 text-white'
                    : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                )}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          {filteredQuestions.map((q) => {
            const statusIcon =
              q.selected_option_id === null ? (
                <MinusCircle className="h-5 w-5 text-slate-400" aria-hidden="true" />
              ) : q.is_correct ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />
              ) : (
                <XCircle className="h-5 w-5 text-red-600" aria-hidden="true" />
              );

            return (
              <Card key={q.question_id}>
                <CardContent className="space-y-4 p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {statusIcon}
                      <Badge tone="primary">Q. {q.position}</Badge>
                      <Badge tone="teal">{q.subject_name}</Badge>
                      <Badge tone="neutral">{q.topic_name}</Badge>
                    </div>
                    <span className="text-xs font-semibold text-slate-600">
                      {q.selected_option_id === null
                        ? 'Unanswered (0)'
                        : q.is_correct
                          ? 'Correct (+1)'
                          : 'Incorrect (-0.25)'}
                    </span>
                  </div>

                  <p className="font-medium text-slate-900">
                    <MathText text={q.question_text} />
                  </p>

                  {q.image_path && (
                    <img
                      src={q.image_path}
                      alt={`Diagram for question ${q.position}`}
                      className="max-h-60 rounded-xl border border-slate-200 object-contain"
                    />
                  )}

                  <ul className="space-y-2 text-sm">
                    {q.options.map((opt) => {
                      const isSelected = q.selected_option_id === opt.id;
                      return (
                        <li
                          key={opt.id}
                          className={cn(
                            'flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5',
                            opt.is_correct && 'border-emerald-400 bg-emerald-50 font-medium',
                            isSelected && !opt.is_correct && 'border-red-300 bg-red-50',
                            !opt.is_correct && !isSelected && 'border-slate-200 bg-white'
                          )}
                        >
                          <span>
                            <strong className="mr-2">{opt.option_label}.</strong>
                            <MathText text={opt.option_text} />
                          </span>
                          <span className="text-xs font-semibold">
                            {opt.is_correct
                              ? 'Correct Option'
                              : isSelected
                                ? 'Your Choice'
                                : ''}
                          </span>
                        </li>
                      );
                    })}
                  </ul>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
                    <p className="text-xs font-bold text-navy-800 uppercase">Explanation</p>
                    <p className="mt-1 leading-relaxed text-slate-700">
                      <MathText text={q.explanation} />
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
