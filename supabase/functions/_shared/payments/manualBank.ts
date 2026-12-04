import type {
  InitiatePaymentContext,
  InitiatePaymentOutput,
  PaymentProviderAdapter,
  VerifyPaymentInput,
  VerifyPaymentOutput,
} from './types.ts';

export class ManualBankTransferProvider implements PaymentProviderAdapter {
  readonly provider = 'manual_bank' as const;

  async initiatePayment(ctx: InitiatePaymentContext): Promise<InitiatePaymentOutput> {
    return {
      provider: 'manual_bank',
      mode: 'manual_instructions',
      instructions: `Transfer exactly NPR ${ctx.amountNpr} using reference ${ctx.merchantReference} and submit your transaction ID or receipt for admin verification.`,
    };
  }

  async verifyPayment(_input: VerifyPaymentInput): Promise<VerifyPaymentOutput> {
    return {
      verified: false,
      providerTransactionId: _input.providerTransactionId ?? _input.merchantReference,
      verifiedAmountNpr: 0,
      rawPayload: _input.callbackPayload,
      failureReason: 'Manual bank transfers must be verified by an administrator.',
    };
  }
}
