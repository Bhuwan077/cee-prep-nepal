export type SupportedProvider = 'manual_bank' | 'esewa' | 'khalti';

export interface InitiatePaymentContext {
  paymentId: string;
  merchantReference: string;
  amountNpr: number;
  planName: string;
  userEmail: string;
  successUrl: string;
  failureUrl: string;
}

export interface InitiatePaymentOutput {
  provider: SupportedProvider;
  mode: 'manual_instructions' | 'redirect' | 'form_post';
  redirectUrl?: string;
  formFields?: Record<string, string>;
  instructions?: string;
}

export interface VerifyPaymentInput {
  merchantReference: string;
  expectedAmountNpr: number;
  providerTransactionId?: string;
  callbackPayload: Record<string, unknown>;
}

export interface VerifyPaymentOutput {
  verified: boolean;
  providerTransactionId: string;
  verifiedAmountNpr: number;
  rawPayload: Record<string, unknown>;
  failureReason?: string;
}

export interface PaymentProviderAdapter {
  readonly provider: SupportedProvider;
  initiatePayment(ctx: InitiatePaymentContext): Promise<InitiatePaymentOutput>;
  verifyPayment(input: VerifyPaymentInput): Promise<VerifyPaymentOutput>;
}
