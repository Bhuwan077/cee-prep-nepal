import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { createServiceRoleClient, getAuthenticatedUserId } from '../_shared/supabaseAdmin.ts';
import { ManualBankTransferProvider } from '../_shared/payments/manualBank.ts';
import { EsewaProvider } from '../_shared/payments/esewa.ts';
import { KhaltiProvider } from '../_shared/payments/khalti.ts';
import type { PaymentProviderAdapter, SupportedProvider } from '../_shared/payments/types.ts';

function resolveProvider(provider: SupportedProvider): PaymentProviderAdapter {
  switch (provider) {
    case 'manual_bank':
      return new ManualBankTransferProvider();
    case 'esewa':
      return new EsewaProvider();
    case 'khalti':
      return new KhaltiProvider();
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const userId = await getAuthenticatedUserId(req);
    const body = (await req.json()) as { planId?: string; provider?: SupportedProvider };
    const planId = body.planId;
    const provider = body.provider ?? 'manual_bank';

    if (!planId || !['manual_bank', 'esewa', 'khalti'].includes(provider)) {
      return jsonResponse({ error: 'Invalid planId or payment provider.' }, 400);
    }

    const adminClient = createServiceRoleClient();
    const { data: plan, error: planErr } = await adminClient
      .from('plans')
      .select('id, name, price_npr, duration_days, is_active')
      .eq('id', planId)
      .eq('is_active', true)
      .single();

    if (planErr || !plan) {
      return jsonResponse({ error: 'Subscription plan not found or inactive.' }, 404);
    }

    const { data: profile } = await adminClient
      .from('profiles')
      .select('email')
      .eq('id', userId)
      .single();

    const merchantReference = `CEE-${Date.now()}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
    const { data: payment, error: insertErr } = await adminClient
      .from('payments')
      .insert({
        user_id: userId,
        plan_id: plan.id,
        provider,
        merchant_reference: merchantReference,
        amount_npr: plan.price_npr,
        currency: 'NPR',
        status: 'pending',
      })
      .select('id, merchant_reference, amount_npr')
      .single();

    if (insertErr || !payment) {
      return jsonResponse({ error: insertErr?.message ?? 'Unable to create payment record.' }, 500);
    }

    const baseUrl = Deno.env.get('APP_BASE_URL') ?? 'http://localhost:5173';
    const adapter = resolveProvider(provider);
    const initiation = await adapter.initiatePayment({
      paymentId: payment.id,
      merchantReference: payment.merchant_reference,
      amountNpr: Number(payment.amount_npr),
      planName: plan.name,
      userEmail: profile?.email ?? '',
      successUrl: `${baseUrl}/dashboard/subscription?payment_ref=${payment.merchant_reference}&provider=${provider}`,
      failureUrl: `${baseUrl}/dashboard/subscription?payment_failed=${payment.merchant_reference}`,
    });

    return jsonResponse({
      payment_id: payment.id,
      merchant_reference: payment.merchant_reference,
      amount_npr: Number(payment.amount_npr),
      initiation,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected server error.';
    const status = message === 'UNAUTHORIZED' ? 401 : 400;
    return jsonResponse({ error: message }, status);
  }
});
