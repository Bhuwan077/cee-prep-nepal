import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { SeoHead } from '@/components/seo/SeoHead';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { adminFetchSubscriptions, adminRevokeSubscription } from '@/services/adminOps.service';

export function AdminSubscriptionsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [feedback, setFeedback] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-subscriptions', page],
    queryFn: () => adminFetchSubscriptions(page, 20),
  });

  const revokeMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      adminRevokeSubscription(id, reason),
    onSuccess: () => {
      setFeedback('Subscription revoked and recorded in audit logs.');
      void queryClient.invalidateQueries({ queryKey: ['admin-subscriptions'] });
    },
  });

  const subscriptions = data?.items ?? [];

  return (
    <div className="space-y-6">
      <SeoHead
        title="Subscription Management"
        description="View active, expired, and revoked subscriptions across students."
        canonicalPath="/admin/subscriptions"
        noIndex
      />

      <div>
        <h1 className="text-2xl font-bold text-navy-800">Subscriptions</h1>
        <p className="mt-1 text-sm text-slate-600">
          Monitor expiration dates, promotional grants, and manual revocations.
        </p>
      </div>

      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {feedback}
        </div>
      )}

      <Card>
        <CardContent className="overflow-x-auto p-0">
          {isLoading ? (
            <div className="p-8 text-sm text-slate-500">Loading subscriptions...</div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-3">User ID</th>
                  <th className="px-4 py-3">Plan / Source</th>
                  <th className="px-4 py-3">Window</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {subscriptions.map((sub) => (
                  <tr key={sub.id}>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">{sub.user_id}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-navy-800">
                        {sub.plan?.name ?? sub.source}
                      </p>
                      <p className="text-xs text-slate-500">{sub.source}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {new Date(sub.starts_at).toLocaleDateString()} &rarr;{' '}
                      {new Date(sub.expires_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        tone={
                          sub.status === 'active'
                            ? 'success'
                            : sub.status === 'revoked'
                              ? 'danger'
                              : 'neutral'
                        }
                      >
                        {sub.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {sub.status === 'active' && (
                        <Button
                          size="sm"
                          variant="danger"
                          isLoading={revokeMutation.isPending}
                          onClick={() => {
                            const reason = window.prompt('Enter revocation reason:');
                            if (reason && reason.trim().length >= 3) {
                              revokeMutation.mutate({ id: sub.id, reason: reason.trim() });
                            }
                          }}
                        >
                          Revoke
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-end gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={page <= 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
          Previous
        </Button>
        <Button size="sm" variant="outline" onClick={() => setPage((p) => p + 1)}>
          Next
        </Button>
      </div>
    </div>
  );
}
