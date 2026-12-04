import { useQuery } from '@tanstack/react-query';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from 'recharts';
import { SeoHead } from '@/components/seo/SeoHead';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { fetchStudentAnalytics } from '@/services/analytics.service';
import { formatDurationSeconds } from '@/lib/scoring';

export function StudentAnalyticsPage() {
  const { data: analytics, isLoading } = useQuery({
    queryKey: ['student-analytics'],
    queryFn: fetchStudentAnalytics,
  });

  if (isLoading) {
    return <div className="p-8 text-sm text-slate-500">Loading performance analytics...</div>;
  }

  const summary = analytics?.summary;
  const trendData = (analytics?.recent_trend ?? []).map((item, idx) => ({
    name: `#${idx + 1}`,
    score: Number(item.score),
    accuracy: item.accuracy_percent !== null ? Number(item.accuracy_percent) : 0,
    label: item.label,
  }));

  const subjectData = (analytics?.subject_stats ?? []).map((sub) => ({
    subject: sub.subject_name,
    accuracy: sub.accuracy_percent !== null ? Number(sub.accuracy_percent) : 0,
  }));

  const avgDurationSec =
    analytics && analytics.recent_trend.length > 0
      ? Math.round(
          analytics.recent_trend.reduce((s, r) => s + r.time_spent_seconds, 0) /
            analytics.recent_trend.length
        )
      : 0;

  return (
    <div className="space-y-6">
      <SeoHead
        title="Performance Analytics"
        description="Track score trends, subject accuracy, weak topics, difficulty stats, and time management."
        canonicalPath="/dashboard/analytics"
        noIndex
      />

      <div>
        <h1 className="text-2xl font-bold text-navy-800">Performance Analytics</h1>
        <p className="mt-1 text-sm text-slate-600">
          Metrics calculated directly from your submitted mock tests and practice attempts.
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Total Attempts</p>
            <p className="mt-1 text-2xl font-bold text-navy-800">
              {summary?.total_attempts ?? 0}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Questions Attempted</p>
            <p className="mt-1 text-2xl font-bold text-navy-800">
              {summary?.total_questions_attempted ?? 0}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Overall Accuracy</p>
            <p className="mt-1 text-2xl font-bold text-teal-700">
              {summary?.overall_accuracy !== null && summary?.overall_accuracy !== undefined
                ? `${summary.overall_accuracy}%`
                : 'N/A'}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Best Score</p>
            <p className="mt-1 text-2xl font-bold text-navy-800">
              {summary?.best_score ?? '—'}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Avg Session Time</p>
            <p className="mt-1 text-2xl font-bold text-navy-800">
              {formatDurationSeconds(avgDurationSec)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Score &amp; Accuracy Trend</CardTitle>
            <CardDescription>
              Tracks net score (after -0.25 negative marking) across your latest attempts.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            {trendData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-500">
                No completed attempts available yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="score" name="Score" stroke="#12345B" strokeWidth={2.5} />
                  <Line type="monotone" dataKey="accuracy" name="Accuracy (%)" stroke="#0D9488" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Subject-Wise Accuracy (%)</CardTitle>
            <CardDescription>
              Compare accuracy across Physics, Chemistry, Botany, Zoology, and Mental Agility.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            {subjectData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-500">
                Complete a test to inspect subject-wise accuracy.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={subjectData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="subject" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="accuracy" name="Accuracy (%)" fill="#2563EB" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Weak Topics + Difficulty Breakdown */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Topic Performance (Lowest Accuracy First)</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto p-0">
            {!analytics || analytics.weak_topics.length === 0 ? (
              <div className="p-6 text-sm text-slate-500">No topic statistics yet.</div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                  <tr>
                    <th className="px-4 py-3">Topic</th>
                    <th className="px-4 py-3 text-right">Correct / Wrong</th>
                    <th className="px-4 py-3 text-right">Accuracy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {analytics.weak_topics.map((wt) => (
                    <tr key={wt.topic_id}>
                      <td className="px-4 py-2.5">
                        <p className="font-medium text-navy-800">{wt.topic_name}</p>
                        <p className="text-xs text-slate-500">{wt.subject_name}</p>
                      </td>
                      <td className="px-4 py-2.5 text-right text-xs">
                        {wt.correct_count} / {wt.incorrect_count}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <Badge
                          tone={(wt.accuracy_percent ?? 0) < 60 ? 'warning' : 'success'}
                        >
                          {wt.accuracy_percent !== null ? `${wt.accuracy_percent}%` : 'N/A'}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Difficulty-Wise Accuracy</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {!analytics || analytics.difficulty_stats.length === 0 ? (
              <p className="text-sm text-slate-500">No attempted questions recorded yet.</p>
            ) : (
              analytics.difficulty_stats.map((df) => (
                <div
                  key={df.difficulty}
                  className="flex items-center justify-between rounded-xl border border-slate-200 p-4 text-sm"
                >
                  <div>
                    <p className="font-semibold capitalize text-navy-800">{df.difficulty}</p>
                    <p className="text-xs text-slate-500">
                      {df.correct_count} correct out of {df.attempted_count} attempted
                    </p>
                  </div>
                  <span className="text-lg font-bold text-navy-800">
                    {df.accuracy_percent !== null ? `${df.accuracy_percent}%` : 'N/A'}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
