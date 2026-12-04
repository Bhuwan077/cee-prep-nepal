import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, ExternalLink, RotateCcw, XCircle } from 'lucide-react';
import { SeoHead } from '@/components/seo/SeoHead';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  adminFetchPayments,
  adminGetPaymentProofUrl,
  adminUpdatePaymentStatus,
  adminVerifyPayment,
} from '@/services/adminOps.service';
import { formatNpr } from '@/lib/scoring';
import type { PaymentStatus } from '@/types/domain.types';

export function AdminPaymentsPage() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<PaymentStatus | ''>('');
  const [page, setPage] = useState(1);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const { data, isLoading } = useQuery({
    queryKey: ['admin-payments', statusFilter, page],
    queryFn: () => adminFetchPayments(statusFilter, page, 20),
  });

  const verifyMutation = useMutation({
    mutationFn: (id: string) => adminVerifyPayment(id, 'Bank transfer verified by admin'),
    onSuccess: () => {
      setFeedback({ type: 'success', text: 'Payment verified and subscription activated.' });
      void queryClient.invalidateQueries({ queryKey: ['admin-payments'] });
    },
    onError: (err) =>
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Verification failed.',
      }),
  });

  const statusMutation = useMutation({
    mutationFn: ({
      id,
      status,
      reason,
    }: {
      id: string;
      status: 'rejected' | 'refunded';
      reason: string;
    }) => adminUpdatePaymentStatus(id, status, reason),
    onSuccess: (_res, vars) => {
      setFeedback({ type: 'success', text: `Payment marked ${vars.status}.` });
      void queryClient.invalidateQueries({ queryKey: ['admin-payments'] });
    },
    onError: (err) =>
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Action failed.',
      }),
  });

  const openProof = async (path: string) => {
    try {
      const url = await adminGetPaymentProofUrl(path);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to open proof file.',
      });
    }
  };

  const payments = data?.items ?? [];

  return (
    <div className="space-y-6">
      <SeoHead
        title="Payment Management"
        description="Verify manual bank transfers, inspect receipts, reject invalid claims, and record refunds."
        canonicalPath="/admin/payments"
        noIndex
      />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-navy-800">Payment Management</h1>
          <p className="mt-1 text-sm text-slate-600">
            Verify transaction references and receipts before activating subscriptions.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as PaymentStatus | '');
            setPage(1);
          }}
          aria-label="Filter payments by status"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="submitted">Submitted (Needs Review)</option>
          <option value="pending">Pending</option>
          <option value="verified">Verified</option>
          <option value="rejected">Rejected</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      {feedback && (
        <div
          className={
            feedback.type === 'success'
              ? 'rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900'
              : 'rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800'
          }
        >
          {feedback.text}
        </div>
      )}

      <Card>
        <CardContent className="overflow-x-auto p-0">
          {isLoading ? (
            <div className="p-8 text-sm text-slate-500">Loading payments...</div>
          ) : payments.length === 0 ? (
            <div className="p-8 text-sm text-slate-500">No payments matched this filter.</div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Reference / Txn ID</th>
                  <th className="px-4 py-3">Plan / Amount</th>
                  <th className="px-4 py-3">Proof</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-navy-800">{p.profile?.full_name}</p>
                      <p className="text-xs text-slate-500">{p.profile?.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs">{p.merchant_reference}</p>
                      <p className="text-xs font-medium capitalize text-navy-800">
                        {p.provider.replace('_', ' ')}
                      </p>
                      <p className="text-xs text-slate-600">
                        Txn: {p.provider_transaction_id ?? '—'}
                      </p>
                      {p.payer_note && <p className="text-xs text-slate-500">{p.payer_note}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium">{p.plan?.name}</p>
                      <p className="text-xs font-semibold text-navy-800">
                        {formatNpr(p.amount_npr)}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      {p.proof_file_path ? (
                        <button
                          type="button"
                          onClick={() => void openProof(p.proof_file_path!)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-medical-600 underline cursor-pointer"
                        >
                          <span>View Receipt</span>
                          <ExternalLink className="h-3 w-3" />
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">None</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        tone={
                          p.status === 'verified'
                            ? 'success'
                            : p.status === 'submitted'
                              ? 'primary'
                              : p.status === 'pending'
                                ? 'warning'
                                : 'danger'
                        }
                      >
                        {p.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        {(p.status === 'submitted' || p.status === 'pending') && (
                          <>
                            <Button
                              size="sm"
                              variant="accent"
                              leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                              isLoading={verifyMutation.isPending}
                              onClick={() => verifyMutation.mutate(p.id)}
                            >
                              Verify
                            </Button>
                            <Button
                              size="sm"
                              variant="danger"
                              leftIcon={<XCircle className="h-3.5 w-3.5" />}
                              isLoading={statusMutation.isPending}
                              onClick={() =>
                                statusMutation.mutate({
                                  id: p.id,
                                  status: 'rejected',
                                  reason: 'Invalid or unmatched bank reference',
                                })
                              }
                            >
                              Reject
                            </Button>
                          </>
                        )}
                        {p.status === 'verified' && (
                          <Button
                            size="sm"
                            variant="outline"
                            leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                            isLoading={statusMutation.isPending}
                            onClick={() =>
                              statusMutation.mutate({
                                id: p.id,
                                status: 'refunded',
                                reason: 'Refunded by administrator',
                              })
                            }
                          >
                            Record Refund
                          </Button>
                        )}
                      </div>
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
