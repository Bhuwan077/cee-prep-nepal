import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Users,
  Crown,
  BookOpen,
  Receipt,
  ClipboardCheck,
  TrendingUp,
} from 'lucide-react';
import { SeoHead } from '@/components/seo/SeoHead';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { adminFetchDashboardMetrics } from '@/services/adminOps.service';
import { formatNpr } from '@/lib/scoring';

export function AdminDashboardPage() {
  const { data: metrics, isLoading } = useQuery({
    queryKey: ['admin-dashboard-metrics'],
    queryFn: adminFetchDashboardMetrics,
  });

  const statCards = [
    {
      label: 'Total Students',
      value: metrics?.total_students ?? 0,
      sub: `+${metrics?.new_registrations_7d ?? 0} in last 7 days`,
      icon: Users,
    },
    {
      label: 'Active Subscribers',
      value: metrics?.active_subscribers ?? 0,
      sub: `${metrics?.expired_subscriptions ?? 0} expired records`,
      icon: Crown,
    },
    {
      label: 'Published Questions',
      value: metrics?.published_questions ?? 0,
      sub: `${metrics?.pending_review_questions ?? 0} pending review (${metrics?.total_questions ?? 0} total)`,
      icon: BookOpen,
    },
    {
      label: 'Submitted Attempts',
      value: metrics?.total_attempts ?? 0,
      sub: 'Mock & practice combined',
      icon: ClipboardCheck,
    },
    {
      label: 'Verified Payments',
      value: metrics?.successful_payments ?? 0,
      sub: `${metrics?.pending_payments ?? 0} awaiting review`,
      icon: Receipt,
    },
    {
      label: 'Gross Revenue',
      value: formatNpr(Number(metrics?.gross_revenue_npr ?? 0)),
      sub: 'Verified transactions',
      icon: TrendingUp,
    },
  ];

  return (
    <div className="space-y-6">
      <SeoHead
        title="Admin Overview"
        description="Platform KPIs, pending reviews, and operational controls."
        canonicalPath="/admin"
        noIndex
      />

      <div>
        <h1 className="text-2xl font-bold text-navy-800">Admin Dashboard</h1>
        <p className="mt-1 text-sm text-slate-600">
          Real-time operational overview of students, question bank, exams, and payments.
        </p>
      </div>

      {isLoading ? (
        <div className="p-8 text-sm text-slate-500">Loading operational metrics...</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <Card key={card.label}>
                <CardContent className="p-5">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>{card.label}</span>
                    <Icon className="h-4 w-4 text-medical-600" aria-hidden="true" />
                  </div>
                  <p className="mt-2 text-2xl font-bold text-navy-800">{card.value}</p>
                  <p className="mt-1 text-xs text-slate-500">{card.sub}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link to="/admin/questions" className="block">
          <Card className="hover:border-medical-600 transition-colors">
            <CardHeader>
              <CardTitle className="text-base">Review Question Bank &rarr;</CardTitle>
            </CardHeader>
          </Card>
        </Link>
        <Link to="/admin/tests" className="block">
          <Card className="hover:border-medical-600 transition-colors">
            <CardHeader>
              <CardTitle className="text-base">Manage Mock Tests &rarr;</CardTitle>
            </CardHeader>
          </Card>
        </Link>
        <Link to="/admin/payments" className="block">
          <Card className="hover:border-medical-600 transition-colors">
            <CardHeader>
              <CardTitle className="text-base">Verify Payments &rarr;</CardTitle>
            </CardHeader>
          </Card>
        </Link>
        <Link to="/admin/audit-logs" className="block">
          <Card className="hover:border-medical-600 transition-colors">
            <CardHeader>
              <CardTitle className="text-base">Inspect Audit Logs &rarr;</CardTitle>
            </CardHeader>
          </Card>
        </Link>
      </div>
    </div>
  );
}
