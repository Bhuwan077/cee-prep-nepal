import { requireSupabaseClient } from '@/services/supabaseClient';
import type { Payment, PaymentProvider, Subscription } from '@/types/domain.types';

export interface QrChannelInfo {
  label: string;
  account_name: string;
  wallet_id: string;
  qr_image_url: string;
}

export interface BankTransferInstructions {
  enabled: boolean;
  account_name?: string;
  wallet_id?: string;
  bank_name?: string;
  account_number?: string;
  branch?: string;
  esewa?: {
    label: string;
    account_name: string;
    esewa_id: string;
    qr_image_url: string;
  };
  khalti?: {
    label: string;
    account_name: string;
    khalti_id: string;
    qr_image_url: string;
  };
  instructions: string;
}

export const DEFAULT_PAYMENT_INSTRUCTIONS: BankTransferInstructions = {
  enabled: true,
  account_name: 'Bhuwan Adhikari',
  wallet_id: '9847685900',
  esewa: {
    label: 'eSewa QR',
    account_name: 'Bhuwan Adhikari',
    esewa_id: '9847685900',
    qr_image_url: '/payments/esewa-qr.jpg',
  },
  khalti: {
    label: 'Khalti by IME QR',
    account_name: 'Bhuwan Adhikari',
    khalti_id: '9847685900',
    qr_image_url: '/payments/khalti-qr.jpg',
  },
  instructions:
    'Important: During payment, write your Full Name and Registered Email ID in the payment remarks/details box along with the reference code, then submit your transaction ID or receipt screenshot below.',
};

export async function fetchBankTransferInstructions(): Promise<BankTransferInstructions> {
  const client = requireSupabaseClient();
  const { data, error } = await client
    .from('platform_settings')
    .select('value')
    .eq('key', 'bank_transfer_instructions')
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data?.value) return DEFAULT_PAYMENT_INSTRUCTIONS;

  const raw = data.value as Partial<BankTransferInstructions>;
  return {
    ...DEFAULT_PAYMENT_INSTRUCTIONS,
    ...raw,
    esewa: raw.esewa ?? DEFAULT_PAYMENT_INSTRUCTIONS.esewa,
    khalti: raw.khalti ?? DEFAULT_PAYMENT_INSTRUCTIONS.khalti,
  };
}

export async function fetchStudentPayments(): Promise<Payment[]> {
  const client = requireSupabaseClient();
  const { data, error } = await client
    .from('payments')
    .select(
      'id, user_id, plan_id, provider, merchant_reference, provider_transaction_id, amount_npr, currency, status, proof_file_path, payer_note, verified_by, verified_at, failure_reason, created_at, updated_at, plan:plans(id, code, name, price_npr, duration_days)'
    )
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return ((data ?? []) as unknown[]).map((row) => {
    const p = row as Payment & { plan?: Payment['plan'] | Payment['plan'][] };
    return {
      ...p,
      amount_npr: Number(p.amount_npr),
      plan: Array.isArray(p.plan) ? p.plan[0] : p.plan,
    } as Payment;
  });
}

export async function fetchStudentSubscriptions(): Promise<Subscription[]> {
  const client = requireSupabaseClient();
  const { data, error } = await client
    .from('subscriptions')
    .select(
      'id, user_id, plan_id, payment_id, source, status, starts_at, expires_at, revoked_at, revoke_reason, created_at, plan:plans(id, code, name, duration_days)'
    )
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return ((data ?? []) as unknown[]).map((row) => {
    const s = row as Subscription & { plan?: Subscription['plan'] | Subscription['plan'][] };
    return {
      ...s,
      plan: Array.isArray(s.plan) ? s.plan[0] : s.plan,
    } as Subscription;
  });
}

export async function createManualPaymentOrder(
  planId: string,
  provider: 'esewa_qr' | 'khalti_qr' | 'manual_bank' | 'manual_qr' = 'esewa_qr'
) {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('create_manual_payment_order', {
    p_plan_id: planId,
    p_provider: provider,
  });
  if (error) throw new Error(error.message);
  return data as {
    payment_id: string;
    merchant_reference: string;
    amount_npr: number;
    plan_name: string;
    duration_days: number;
    provider?: PaymentProvider;
  };
}

export async function uploadPaymentProofFile(userId: string, file: File): Promise<string> {
  const client = requireSupabaseClient();
  if (file.size > 3 * 1024 * 1024) {
    throw new Error('Payment receipt must be 3 MB or smaller.');
  }
  const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
  const filePath = `${userId}/${Date.now()}-${crypto.randomUUID()}.${ext}`;
  const { error } = await client.storage.from('payment-proofs').upload(filePath, file, {
    upsert: false,
  });
  if (error) throw new Error(error.message);
  return filePath;
}

export async function submitManualPaymentProof(input: {
  paymentId: string;
  transactionRef: string;
  proofFilePath?: string | null;
  payerNote?: string;
}) {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('submit_manual_payment_proof', {
    p_payment_id: input.paymentId,
    p_provider_transaction_id: input.transactionRef,
    p_proof_file_path: input.proofFilePath ?? null,
    p_payer_note: input.payerNote ?? null,
  });
  if (error) throw new Error(error.message);
  return data as { payment_id: string; status: string };
}

export async function initiateGatewayPayment(planId: string, provider: PaymentProvider) {
  const client = requireSupabaseClient();
  const { data, error } = await client.functions.invoke('initiate-payment', {
    body: { planId, provider },
  });
  if (error) throw new Error(error.message);
  if (data?.error) throw new Error(String(data.error));
  return data;
}

export async function verifyGatewayCallback(payload: {
  merchantReference: string;
  providerTransactionId?: string;
  callbackPayload: Record<string, unknown>;
}) {
  const client = requireSupabaseClient();
  const { data, error } = await client.functions.invoke('verify-payment', {
    body: payload,
  });
  if (error) throw new Error(error.message);
  if (data?.error) throw new Error(String(data.error));
  return data;
}
