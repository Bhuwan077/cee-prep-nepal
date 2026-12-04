import { useQuery } from '@tanstack/react-query';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { SeoHead } from '@/components/seo/SeoHead';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { adminFetchDashboardMetrics } from '@/services/adminOps.service';
import { fetchPracticeAvailability } from '@/services/practice.service';
import { formatNpr } from '@/lib/scoring';

export function AdminAnalyticsPage() {
  const { data: metrics } = useQuery({
    queryKey: ['admin-dashboard-metrics'],
    queryFn: adminFetchDashboardMetrics,
  });

  const { data: availability = [] } = useQuery({
    queryKey: ['practice-availability'],
    queryFn: fetchPracticeAvailability,
  });

  const subjectChart = Array.from(
    availability.reduce((map, row) => {
      map.set(row.subject_name, (map.get(row.subject_name) ?? 0) + row.total_published);
      return map;
    }, new Map<string, number>())
  ).map(([subject, published]) => ({ subject, published }));

  return (
    <div className="space-y-6">
      <SeoHead
        title="Business Analytics"
        description="Subscription revenue, student growth, and question bank coverage analytics."
        canonicalPath="/admin/analytics"
        noIndex
      />

      <div>
        <h1 className="text-2xl font-bold text-navy-800">Business &amp; Content Analytics</h1>
        <p className="mt-1 text-sm text-slate-600">
          Verified revenue, subscriber status, and published question bank progress.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Gross Revenue</p>
            <p className="mt-1 text-xl font-bold text-navy-800">
              {formatNpr(Number(metrics?.gross_revenue_npr ?? 0))}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Active Subscribers</p>
            <p className="mt-1 text-xl font-bold text-teal-700">
              {metrics?.active_subscribers ?? 0}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Total Students</p>
            <p className="mt-1 text-xl font-bold text-navy-800">
              {metrics?.total_students ?? 0}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Published Questions</p>
            <p className="mt-1 text-xl font-bold text-navy-800">
              {metrics?.published_questions ?? 0}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Published Question Bank Coverage by Subject</CardTitle>
          <CardDescription>
            Target initial distribution: Physics 500, Chemistry 500, Botany 400, Zoology 400, MAT
            200.
          </CardDescription>
        </CardHeader>
        <CardContent className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={subjectChart}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="subject" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="published" name="Published Questions" fill="#12345B" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
