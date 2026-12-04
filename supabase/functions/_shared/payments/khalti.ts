import type {
  InitiatePaymentContext,
  InitiatePaymentOutput,
  PaymentProviderAdapter,
  VerifyPaymentInput,
  VerifyPaymentOutput,
} from './types.ts';

export class KhaltiProvider implements PaymentProviderAdapter {
  readonly provider = 'khalti' as const;

  private getConfig() {
    const secretKey = Deno.env.get('KHALTI_SECRET_KEY');
    const initiateUrl =
      Deno.env.get('KHALTI_INITIATE_URL') ?? 'https://a.khalti.com/api/v2/epayment/initiate/';
    const verifyUrl =
      Deno.env.get('KHALTI_VERIFY_URL') ?? 'https://a.khalti.com/api/v2/epayment/lookup/';

    if (!secretKey) {
      throw new Error(
        'KHALTI_NOT_CONFIGURED: Configure KHALTI_SECRET_KEY in Supabase Edge Function secrets.'
      );
    }

    return { secretKey, initiateUrl, verifyUrl };
  }

  async initiatePayment(ctx: InitiatePaymentContext): Promise<InitiatePaymentOutput> {
    const cfg = this.getConfig();
    const response = await fetch(cfg.initiateUrl, {
      method: 'POST',
      headers: {
        Authorization: `Key ${cfg.secretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        return_url: ctx.successUrl,
        website_url: ctx.successUrl,
        amount: Math.round(ctx.amountNpr * 100), // Khalti expects paisa
        purchase_order_id: ctx.merchantReference,
        purchase_order_name: ctx.planName,
        customer_info: {
          email: ctx.userEmail,
        },
      }),
    });

    const data = (await response.json()) as Record<string, unknown>;
    if (!response.ok || !data.payment_url) {
      throw new Error(`KHALTI_INITIATE_FAILED: ${JSON.stringify(data)}`);
    }

    return {
      provider: 'khalti',
      mode: 'redirect',
      redirectUrl: String(data.payment_url),
    };
  }

  async verifyPayment(input: VerifyPaymentInput): Promise<VerifyPaymentOutput> {
    const cfg = this.getConfig();
    const pidx = String(input.callbackPayload.pidx ?? input.providerTransactionId ?? '');
    if (!pidx) {
      return {
        verified: false,
        providerTransactionId: '',
        verifiedAmountNpr: 0,
        rawPayload: input.callbackPayload,
        failureReason: 'Missing Khalti pidx identifier.',
      };
    }

    const response = await fetch(cfg.verifyUrl, {
      method: 'POST',
      headers: {
        Authorization: `Key ${cfg.secretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ pidx }),
    });

    const data = (await response.json()) as Record<string, unknown>;
    const status = String(data.status ?? '');
    const totalPaisa = Number(data.total_amount ?? 0);
    const verifiedNpr = totalPaisa / 100;
    const txnId = String(data.transaction_id ?? pidx);

    if (!response.ok || status !== 'Completed' || verifiedNpr !== input.expectedAmountNpr) {
      return {
        verified: false,
        providerTransactionId: txnId,
        verifiedAmountNpr: verifiedNpr,
        rawPayload: data,
        failureReason: `Khalti lookup returned status "${status}" and amount NPR ${verifiedNpr}.`,
      };
    }

    return {
      verified: true,
      providerTransactionId: txnId,
      verifiedAmountNpr: verifiedNpr,
      rawPayload: data,
    };
  }
}
