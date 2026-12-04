import { useEffect, useState, type ChangeEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  CheckCircle2,
  Crown,
  QrCode,
  Receipt,
  Upload,
} from 'lucide-react';
import { SeoHead } from '@/components/seo/SeoHead';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/features/auth/AuthContext';
import { fetchActivePlans } from '@/services/catalog.service';
import {
  createManualPaymentOrder,
  DEFAULT_PAYMENT_INSTRUCTIONS,
  fetchBankTransferInstructions,
  fetchStudentPayments,
  fetchStudentSubscriptions,
  initiateGatewayPayment,
  submitManualPaymentProof,
  uploadPaymentProofFile,
  verifyGatewayCallback,
} from '@/services/payment.service';
import { formatNpr } from '@/lib/scoring';
import { cn } from '@/lib/cn';
import type { Payment, PaymentProvider, PaymentStatus, Plan } from '@/types/domain.types';

const PAYMENT_STATUS_TONE: Record<
  PaymentStatus,
  'neutral' | 'warning' | 'success' | 'danger' | 'primary'
> = {
  pending: 'warning',
  submitted: 'primary',
  verified: 'success',
  failed: 'danger',
  rejected: 'danger',
  refunded: 'neutral',
};

type QrProvider = 'esewa_qr' | 'khalti_qr';

export function SubscriptionPage() {
  const { user, profile, activeSubscription, isPremium, refreshProfile } = useAuth();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  const [activeOrder, setActiveOrder] = useState<{
    payment_id: string;
    merchant_reference: string;
    amount_npr: number;
    plan_name: string;
    provider: QrProvider;
  } | null>(null);
  const [txnRef, setTxnRef] = useState('');
  const [payerNote, setPayerNote] = useState('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const directGatewaysEnabled = import.meta.env.VITE_ENABLE_DIRECT_GATEWAYS === 'true';

  const { data: plans = [], isLoading: loadingPlans } = useQuery({
    queryKey: ['plans'],
    queryFn: fetchActivePlans,
  });

  const { data: paymentInfo = DEFAULT_PAYMENT_INSTRUCTIONS } = useQuery({
    queryKey: ['bank-instructions'],
    queryFn: fetchBankTransferInstructions,
  });

  const { data: payments = [] } = useQuery({
    queryKey: ['student-payments'],
    queryFn: fetchStudentPayments,
  });

  const { data: subscriptions = [] } = useQuery({
    queryKey: ['student-subscriptions'],
    queryFn: fetchStudentSubscriptions,
  });

  // Handle gateway return callback verification server-side (never activates from URL alone)
  const paymentRefParam = searchParams.get('payment_ref');
  const pidxParam = searchParams.get('pidx');
  useEffect(() => {
    if (!paymentRefParam) return;
    let active = true;

    verifyGatewayCallback({
      merchantReference: paymentRefParam,
      providerTransactionId: pidxParam ?? undefined,
      callbackPayload: Object.fromEntries(searchParams.entries()),
    })
      .then(async () => {
        if (!active) return;
        setMessage({
          type: 'success',
          text: 'Payment verified on server and Premium subscription activated.',
        });
        await refreshProfile();
        await queryClient.invalidateQueries({ queryKey: ['student-payments'] });
        await queryClient.invalidateQueries({ queryKey: ['student-subscriptions'] });
        setSearchParams({});
      })
      .catch((err) => {
        if (!active) return;
        setMessage({
          type: 'error',
          text: err instanceof Error ? err.message : 'Payment verification failed.',
        });
      });

    return () => {
      active = false;
    };
  }, [paymentRefParam, pidxParam, searchParams, setSearchParams, refreshProfile, queryClient]);

  const startManualMutation = useMutation({
    mutationFn: ({ plan, provider }: { plan: Plan; provider: QrProvider }) =>
      createManualPaymentOrder(plan.id, provider),
    onSuccess: (res, vars) => {
      setActiveOrder({
        payment_id: res.payment_id,
        merchant_reference: res.merchant_reference,
        amount_npr: res.amount_npr,
        plan_name: res.plan_name,
        provider: vars.provider,
      });
      const defaultDetails = [
        profile?.full_name ? `Name: ${profile.full_name}` : null,
        user?.email ? `Email: ${user.email}` : null,
      ]
        .filter(Boolean)
        .join(' | ');
      setPayerNote(defaultDetails);
      setMessage(null);
      void queryClient.invalidateQueries({ queryKey: ['student-payments'] });
    },
    onError: (err) => {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to start payment order.',
      });
    },
  });

  const submitProofMutation = useMutation({
    mutationFn: async () => {
      if (!activeOrder || !user) throw new Error('No pending order selected.');
      let proofPath: string | null = null;
      if (proofFile) {
        proofPath = await uploadPaymentProofFile(user.id, proofFile);
      }
      return submitManualPaymentProof({
        paymentId: activeOrder.payment_id,
        transactionRef: txnRef,
        proofFilePath: proofPath,
        payerNote,
      });
    },
    onSuccess: () => {
      setActiveOrder(null);
      setTxnRef('');
      setPayerNote('');
      setProofFile(null);
      setMessage({
        type: 'success',
        text: 'Payment details submitted. Your Premium access activates as soon as an administrator verifies the transfer.',
      });
      void queryClient.invalidateQueries({ queryKey: ['student-payments'] });
    },
    onError: (err) => {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to submit proof.',
      });
    },
  });

  const gatewayMutation = useMutation({
    mutationFn: ({ planId, provider }: { planId: string; provider: PaymentProvider }) =>
      initiateGatewayPayment(planId, provider),
    onSuccess: (res: {
      initiation?: { mode?: string; redirectUrl?: string; formFields?: Record<string, string> };
    }) => {
      const init = res.initiation;
      if (init?.mode === 'redirect' && init.redirectUrl) {
        window.location.assign(init.redirectUrl);
        return;
      }
      if (init?.mode === 'form_post' && init.redirectUrl && init.formFields) {
        const form = document.createElement('form');
        form.method = 'POST';
        form.action = init.redirectUrl;
        for (const [key, val] of Object.entries(init.formFields)) {
          const input = document.createElement('input');
          input.type = 'hidden';
          input.name = key;
          input.value = val;
          form.appendChild(input);
        }
        document.body.appendChild(form);
        form.submit();
      }
    },
    onError: (err) => {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to initiate gateway payment.',
      });
    },
  });

  const handleResumePendingPayment = (payment: Payment) => {
    const qrProvider: QrProvider = payment.provider === 'khalti_qr' ? 'khalti_qr' : 'esewa_qr';
    setActiveOrder({
      payment_id: payment.id,
      merchant_reference: payment.merchant_reference,
      amount_npr: payment.amount_npr,
      plan_name: payment.plan?.name ?? 'Premium Plan',
      provider: qrProvider,
    });
    const defaultDetails = [
      profile?.full_name ? `Name: ${profile.full_name}` : null,
      user?.email ? `Email: ${user.email}` : null,
    ]
      .filter(Boolean)
      .join(' | ');
    setPayerNote(payment.payer_note || defaultDetails);
  };

  const activeQr =
    activeOrder?.provider === 'khalti_qr'
      ? {
          title: paymentInfo.khalti?.label || 'Khalti by IME QR',
          accountName: paymentInfo.khalti?.account_name || 'Bhuwan Adhikari',
          walletId: paymentInfo.khalti?.khalti_id || '9847685900',
          qrUrl: paymentInfo.khalti?.qr_image_url || '/payments/khalti-qr.jpg',
        }
      : {
          title: paymentInfo.esewa?.label || 'eSewa QR',
          accountName: paymentInfo.esewa?.account_name || 'Bhuwan Adhikari',
          walletId: paymentInfo.esewa?.esewa_id || '9847685900',
          qrUrl: paymentInfo.esewa?.qr_image_url || '/payments/esewa-qr.jpg',
        };

  return (
    <div className="space-y-6">
      <SeoHead
        title="Subscription & Payments"
        description="Manage your CEE Prep Nepal Premium plan, NPR renewals, and eSewa/Khalti QR payments."
        canonicalPath="/dashboard/subscription"
        noIndex
      />

      {/* Current Membership Banner */}
      <Card className={isPremium ? 'border-teal-200 bg-teal-50/60' : 'border-navy-100 bg-white'}>
        <CardContent className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Crown
                className={isPremium ? 'h-5 w-5 text-teal-600' : 'h-5 w-5 text-slate-400'}
                aria-hidden="true"
              />
              <h1 className="text-xl font-bold text-navy-800">
                {isPremium ? 'Premium Membership Active' : 'Free Plan Active'}
              </h1>
            </div>
            <p className="text-sm text-slate-600">
              {isPremium && activeSubscription
                ? `Valid until ${new Date(activeSubscription.expires_at).toLocaleString()}. Renewing now extends directly from this expiry date.`
                : 'Upgrade to unlock unlimited mock tests, subject & topic drills, custom tests, and analytics.'}
            </p>
          </div>
          <Badge tone={isPremium ? 'teal' : 'primary'}>
            {isPremium ? 'Premium' : 'Free Tier'}
          </Badge>
        </CardContent>
      </Card>

      {message && (
        <div
          role="alert"
          className={
            message.type === 'success'
              ? 'flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900'
              : 'flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800'
          }
        >
          {message.type === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          ) : (
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {/* Database-Driven Plans */}
      <div>
        <h2 className="mb-4 text-lg font-bold text-navy-800">Available Premium Packages (NPR)</h2>
        {loadingPlans ? (
          <p className="text-sm text-slate-500">Loading subscription plans...</p>
        ) : (
          <div className="grid gap-5 md:grid-cols-3">
            {plans.map((plan) => (
              <Card key={plan.id} className="flex flex-col">
                <CardContent className="flex flex-1 flex-col justify-between gap-5 p-6">
                  <div>
                    <h3 className="text-lg font-bold text-navy-800">{plan.name}</h3>
                    <p className="mt-2 text-3xl font-extrabold text-navy-800">
                      {formatNpr(plan.price_npr)}
                    </p>
                    <p className="text-xs font-medium text-slate-500">
                      {plan.duration_days} Days Validity
                    </p>
                    <p className="mt-3 text-sm text-slate-600">{plan.description}</p>
                    <ul className="mt-4 space-y-2 text-xs text-slate-700">
                      {plan.features.map((f) => (
                        <li key={f} className="flex items-start gap-1.5">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2 border-t border-slate-100 pt-4">
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        size="sm"
                        variant="primary"
                        leftIcon={<QrCode className="h-4 w-4" />}
                        isLoading={startManualMutation.isPending}
                        onClick={() =>
                          startManualMutation.mutate({ plan, provider: 'esewa_qr' })
                        }
                      >
                        eSewa QR
                      </Button>
                      <Button
                        size="sm"
                        variant="accent"
                        leftIcon={<QrCode className="h-4 w-4" />}
                        isLoading={startManualMutation.isPending}
                        onClick={() =>
                          startManualMutation.mutate({ plan, provider: 'khalti_qr' })
                        }
                      >
                        Khalti QR
                      </Button>
                    </div>
                    {directGatewaysEnabled && (
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          isLoading={gatewayMutation.isPending}
                          onClick={() =>
                            gatewayMutation.mutate({ planId: plan.id, provider: 'esewa' })
                          }
                        >
                          eSewa Auto
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          isLoading={gatewayMutation.isPending}
                          onClick={() =>
                            gatewayMutation.mutate({ planId: plan.id, provider: 'khalti' })
                          }
                        >
                          Khalti Auto
                        </Button>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Active QR Payment Checkout Box */}
      {activeOrder && (
        <Card className="border-2 border-medical-600">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle>Complete Payment &mdash; {activeOrder.plan_name}</CardTitle>
                <CardDescription>
                  Reference Code:{' '}
                  <strong className="font-mono text-navy-800">
                    {activeOrder.merchant_reference}
                  </strong>{' '}
                  &middot; Exact Amount: <strong>{formatNpr(activeOrder.amount_npr)}</strong>
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setActiveOrder({ ...activeOrder, provider: 'esewa_qr' })}
                  className={cn(
                    'rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer',
                    activeOrder.provider === 'esewa_qr'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                      : 'border-slate-300 bg-white text-slate-700'
                  )}
                >
                  eSewa QR
                </button>
                <button
                  type="button"
                  onClick={() => setActiveOrder({ ...activeOrder, provider: 'khalti_qr' })}
                  className={cn(
                    'rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer',
                    activeOrder.provider === 'khalti_qr'
                      ? 'border-red-600 bg-red-50 text-red-800'
                      : 'border-slate-300 bg-white text-slate-700'
                  )}
                >
                  Khalti QR
                </button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="grid gap-6 md:grid-cols-2">
            <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
              <div className="flex items-center justify-between">
                <p className="font-bold text-navy-800">{activeQr.title}</p>
                <Badge tone="primary">{formatNpr(activeOrder.amount_npr)}</Badge>
              </div>

              <div className="flex justify-center rounded-xl border border-slate-200 bg-white p-3">
                <img
                  src={activeQr.qrUrl}
                  alt={`${activeQr.title} payment code for ${activeQr.accountName}`}
                  className="max-h-72 w-auto rounded-lg object-contain"
                />
              </div>

              <div className="space-y-1 text-xs text-slate-700">
                <p>
                  <strong>Account Holder:</strong> {activeQr.accountName}
                </p>
                <p>
                  <strong>eSewa / Khalti ID:</strong>{' '}
                  <span className="font-mono font-semibold text-navy-800">{activeQr.walletId}</span>
                </p>
              </div>

              <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-950">
                <p className="font-bold">Important Payment Details Note:</p>
                <p className="mt-1">
                  When sending money via eSewa or Khalti, please{' '}
                  <strong>write your Full Name and Registered Email ID</strong> in the payment
                  remarks / details box (along with reference{' '}
                  <span className="font-mono font-semibold">{activeOrder.merchant_reference}</span>
                  ).
                </p>
              </div>
            </div>

            <div className="space-y-4 text-sm">
              <p className="text-xs leading-relaxed text-slate-600">
                {paymentInfo.instructions}
              </p>

              <div>
                <label htmlFor="txnRef" className="block font-medium text-slate-700">
                  eSewa / Khalti Transaction ID (Reference Code)
                </label>
                <input
                  id="txnRef"
                  type="text"
                  value={txnRef}
                  onChange={(e) => setTxnRef(e.target.value)}
                  placeholder="e.g. 0847123456 or Khalti Ref ID"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>

              <div>
                <label htmlFor="receiptFile" className="block font-medium text-slate-700">
                  Upload Payment Screenshot (Recommended, PNG/JPG/PDF, max 3 MB)
                </label>
                <div className="mt-1 flex items-center gap-2">
                  <label
                    htmlFor="receiptFile"
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-navy-800 cursor-pointer"
                  >
                    <Upload className="h-4 w-4" />
                    <span>{proofFile ? proofFile.name : 'Choose Receipt Screenshot'}</span>
                  </label>
                  <input
                    id="receiptFile"
                    type="file"
                    accept="image/png,image/jpeg,image/webp,application/pdf"
                    onChange={(e: ChangeEvent<HTMLInputElement>) =>
                      setProofFile(e.target.files?.[0] ?? null)
                    }
                    className="sr-only"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="payerNote" className="block font-medium text-slate-700">
                  Your Name &amp; Registered Email ID Used in Payment Details
                </label>
                <input
                  id="payerNote"
                  type="text"
                  value={payerNote}
                  onChange={(e) => setPayerNote(e.target.value)}
                  placeholder="Full Name | registered-email@example.com"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>

              <div className="flex flex-wrap gap-2 pt-2">
                <Button
                  isLoading={submitProofMutation.isPending}
                  onClick={() => submitProofMutation.mutate()}
                >
                  Submit Payment Verification Request
                </Button>
                <Button variant="outline" onClick={() => setActiveOrder(null)}>
                  Cancel
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Payment & Subscription History */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Receipt className="h-5 w-5 text-medical-600" />
              <span>Payment History</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto p-0">
            {payments.length === 0 ? (
              <div className="p-6 text-sm text-slate-500">No payments recorded yet.</div>
            ) : (
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                  <tr>
                    <th className="px-4 py-3">Reference</th>
                    <th className="px-4 py-3">Plan / Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.map((p) => {
                    const isManualProvider =
                      p.provider === 'manual_bank' ||
                      p.provider === 'manual_qr' ||
                      p.provider === 'esewa_qr' ||
                      p.provider === 'khalti_qr';

                    return (
                      <tr key={p.id}>
                        <td className="px-4 py-3">
                          <p className="font-mono text-xs font-semibold text-navy-800">
                            {p.merchant_reference}
                          </p>
                          <p className="text-xs text-slate-500">
                            {p.provider.replace('_', ' ')} &middot;{' '}
                            {new Date(p.created_at).toLocaleDateString()}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium">{p.plan?.name}</p>
                          <p className="text-xs text-slate-600">{formatNpr(p.amount_npr)}</p>
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={PAYMENT_STATUS_TONE[p.status]}>{p.status}</Badge>
                          {p.failure_reason && (
                            <p className="mt-1 text-[11px] text-red-600">{p.failure_reason}</p>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {(p.status === 'pending' || p.status === 'rejected') &&
                            isManualProvider && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleResumePendingPayment(p)}
                              >
                                Submit Proof
                              </Button>
                            )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Subscription History</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto p-0">
            {subscriptions.length === 0 ? (
              <div className="p-6 text-sm text-slate-500">No subscription records yet.</div>
            ) : (
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                  <tr>
                    <th className="px-4 py-3">Plan / Source</th>
                    <th className="px-4 py-3">Window</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {subscriptions.map((sub) => (
                    <tr key={sub.id}>
                      <td className="px-4 py-3 font-medium text-navy-800">
                        {sub.plan?.name ?? sub.source}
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
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
