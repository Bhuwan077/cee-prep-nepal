import type {
  InitiatePaymentContext,
  InitiatePaymentOutput,
  PaymentProviderAdapter,
  VerifyPaymentInput,
  VerifyPaymentOutput,
} from './types.ts';

export class EsewaProvider implements PaymentProviderAdapter {
  readonly provider = 'esewa' as const;

  private getConfig() {
    const merchantCode = Deno.env.get('ESEWA_MERCHANT_CODE');
    const secretKey = Deno.env.get('ESEWA_SECRET_KEY');
    const verifyUrl =
      Deno.env.get('ESEWA_VERIFY_URL') ??
      'https://rc-epay.esewa.com.np/api/epay/transaction/status/';
    const formUrl =
      Deno.env.get('ESEWA_FORM_URL') ?? 'https://rc-epay.esewa.com.np/api/epay/main/v2/form';

    if (!merchantCode || !secretKey) {
      throw new Error(
        'ESEWA_NOT_CONFIGURED: Configure ESEWA_MERCHANT_CODE and ESEWA_SECRET_KEY in Supabase Edge Function secrets.'
      );
    }

    return { merchantCode, secretKey, verifyUrl, formUrl };
  }

  private async signMessage(message: string, secretKey: string): Promise<string> {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secretKey),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
    return btoa(String.fromCharCode(...new Uint8Array(sig)));
  }

  async initiatePayment(ctx: InitiatePaymentContext): Promise<InitiatePaymentOutput> {
    const cfg = this.getConfig();
    const totalAmount = ctx.amountNpr.toFixed(2);
    const signedFieldNames = 'total_amount,transaction_uuid,product_code';
    const message = `total_amount=${totalAmount},transaction_uuid=${ctx.merchantReference},product_code=${cfg.merchantCode}`;
    const signature = await this.signMessage(message, cfg.secretKey);

    return {
      provider: 'esewa',
      mode: 'form_post',
      redirectUrl: cfg.formUrl,
      formFields: {
        amount: totalAmount,
        tax_amount: '0',
        total_amount: totalAmount,
        transaction_uuid: ctx.merchantReference,
        product_code: cfg.merchantCode,
        product_service_charge: '0',
        product_delivery_charge: '0',
        success_url: ctx.successUrl,
        failure_url: ctx.failureUrl,
        signed_field_names: signedFieldNames,
        signature,
      },
    };
  }

  async verifyPayment(input: VerifyPaymentInput): Promise<VerifyPaymentOutput> {
    const cfg = this.getConfig();
    const url = new URL(cfg.verifyUrl);
    url.searchParams.set('product_code', cfg.merchantCode);
    url.searchParams.set('total_amount', input.expectedAmountNpr.toFixed(2));
    url.searchParams.set('transaction_uuid', input.merchantReference);

    const response = await fetch(url.toString(), { method: 'GET' });
    if (!response.ok) {
      return {
        verified: false,
        providerTransactionId: input.providerTransactionId ?? '',
        verifiedAmountNpr: 0,
        rawPayload: { http_status: response.status },
        failureReason: `eSewa verification request failed with status ${response.status}.`,
      };
    }

    const data = (await response.json()) as Record<string, unknown>;
    const status = String(data.status ?? '').toUpperCase();
    const verifiedAmount = Number(data.total_amount ?? 0);
    const refId = String(data.ref_id ?? input.providerTransactionId ?? '');

    if (status !== 'COMPLETE' || verifiedAmount !== input.expectedAmountNpr || !refId) {
      return {
        verified: false,
        providerTransactionId: refId,
        verifiedAmountNpr: verifiedAmount,
        rawPayload: data,
        failureReason: `eSewa status "${status}" or amount mismatch (${verifiedAmount}).`,
      };
    }

    return {
      verified: true,
      providerTransactionId: refId,
      verifiedAmountNpr: verifiedAmount,
      rawPayload: data,
    };
  }
}
