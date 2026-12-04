import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { SeoHead } from '@/components/seo/SeoHead';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { fetchStudentAttempts } from '@/services/exam.service';
import { formatDurationSeconds } from '@/lib/scoring';

export function HistoryPage() {
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['student-attempts', page],
    queryFn: () => fetchStudentAttempts(page, 15),
  });

  const attempts = data?.items ?? [];
  const totalCount = data?.totalCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / 15));

  return (
    <div className="space-y-6">
      <SeoHead
        title="Attempt History"
        description="Review all past mock examinations and practice sessions."
        canonicalPath="/dashboard/history"
        noIndex
      />

      <div>
        <h1 className="text-2xl font-bold text-navy-800">Examination &amp; Practice History</h1>
        <p className="mt-1 text-sm text-slate-600">
          Historical attempts, scores, and explanations remain accessible even if a Premium plan
          expires.
        </p>
      </div>

      <Card>
        <CardContent className="overflow-x-auto p-0">
          {isLoading ? (
            <div className="p-8 text-center text-sm text-slate-500">Loading attempt history...</div>
          ) : attempts.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              You have not started any mock examinations or practice sessions yet.
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                <tr>
                  <th className="px-5 py-3">Test / Mode</th>
                  <th className="px-5 py-3">Started</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Score</th>
                  <th className="px-5 py-3 text-right">Accuracy</th>
                  <th className="px-5 py-3 text-right">Duration</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attempts.map((a) => (
                  <tr key={a.id}>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-navy-800">
                        {a.test?.title ?? 'Custom Practice Session'}
                      </p>
                      <p className="text-xs capitalize text-slate-500">
                        {a.attempt_mode.replace('_', ' ')}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600">
                      {new Date(a.started_at).toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge tone={a.status === 'in_progress' ? 'warning' : 'success'}>
                        {a.status.replace('_', ' ')}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right font-semibold">
                      {a.status === 'in_progress' ? '—' : `${a.score} / ${a.max_score}`}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {a.accuracy_percent !== null ? `${a.accuracy_percent}%` : 'N/A'}
                    </td>
                    <td className="px-5 py-3.5 text-right text-xs text-slate-600">
                      {formatDurationSeconds(a.time_spent_seconds)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {a.status === 'in_progress' ? (
                        <Link
                          to={`/exam/${a.id}`}
                          className="font-semibold text-teal-700 underline"
                        >
                          Resume
                        </Link>
                      ) : (
                        <Link
                          to={`/dashboard/results/${a.id}`}
                          className="font-semibold text-medical-600 underline"
                        >
                          View Result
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

      <div className="flex items-center justify-between text-sm text-slate-600">
        <span>
          Page {page} of {totalPages}
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}
