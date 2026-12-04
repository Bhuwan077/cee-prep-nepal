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
    const body = (await req.json()) as {
      merchantReference?: string;
      providerTransactionId?: string;
      callbackPayload?: Record<string, unknown>;
    };

    if (!body.merchantReference) {
      return jsonResponse({ error: 'merchantReference is required.' }, 400);
    }

    const adminClient = createServiceRoleClient();
    const { data: payment, error: payErr } = await adminClient
      .from('payments')
      .select('id, user_id, provider, merchant_reference, amount_npr, status')
      .eq('merchant_reference', body.merchantReference)
      .single();

    if (payErr || !payment || payment.user_id !== userId) {
      return jsonResponse({ error: 'Payment record not found.' }, 404);
    }

    if (payment.status === 'verified') {
      return jsonResponse({ verified: true, already_verified: true, payment_id: payment.id });
    }

    const adapter = resolveProvider(payment.provider as SupportedProvider);
    const result = await adapter.verifyPayment({
      merchantReference: payment.merchant_reference,
      expectedAmountNpr: Number(payment.amount_npr),
      providerTransactionId: body.providerTransactionId,
      callbackPayload: body.callbackPayload ?? {},
    });

    if (!result.verified) {
      await adminClient
        .from('payments')
        .update({
          status: payment.provider === 'manual_bank' ? payment.status : 'failed',
          failure_reason: result.failureReason ?? 'Provider verification rejected.',
          provider_payload: result.rawPayload,
        })
        .eq('id', payment.id);

      return jsonResponse({ verified: false, error: result.failureReason }, 400);
    }

    const { data: activation, error: actErr } = await adminClient.rpc(
      'activate_subscription_from_payment',
      {
        p_payment_id: payment.id,
        p_provider_transaction_id: result.providerTransactionId,
        p_verified_amount: result.verifiedAmountNpr,
        p_provider_payload: result.rawPayload,
        p_actor_id: null,
      }
    );

    if (actErr) {
      return jsonResponse({ error: actErr.message }, 400);
    }

    return jsonResponse({ verified: true, activation });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Verification error.';
    const status = message === 'UNAUTHORIZED' ? 401 : 400;
    return jsonResponse({ error: message }, status);
  }
});
