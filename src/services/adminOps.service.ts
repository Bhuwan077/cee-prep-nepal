import { requireSupabaseClient } from '@/services/supabaseClient';
import type { AdminAuditLog, Payment, PaymentStatus, Profile, Subscription } from '@/types/domain.types';

export interface AdminDashboardMetrics {
  total_students: number;
  new_registrations_7d: number;
  active_subscribers: number;
  expired_subscriptions: number;
  total_attempts: number;
  total_questions: number;
  published_questions: number;
  pending_review_questions: number;
  successful_payments: number;
  pending_payments: number;
  gross_revenue_npr: number;
}

export async function adminFetchDashboardMetrics(): Promise<AdminDashboardMetrics> {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('admin_get_dashboard_metrics');
  if (error) throw new Error(error.message);
  return data as AdminDashboardMetrics;
}

export async function adminFetchStudents(search = '', page = 1, pageSize = 20) {
  const client = requireSupabaseClient();
  const from = (Math.max(1, page) - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = client
    .from('profiles')
    .select(
      'id, full_name, email, target_program_id, role, is_suspended, suspended_reason, free_mock_consumed_at, free_mock_attempt_id, created_at, updated_at, program:programs(id, code, name, description, is_active, display_order)',
      { count: 'exact' }
    )
    .order('created_at', { ascending: false })
    .range(from, to);

  if (search.trim()) {
    const q = search.trim();
    query = query.or(`full_name.ilike.%${q}%,email.ilike.%${q}%`);
  }

  const { data, count, error } = await query;
  if (error) throw new Error(error.message);

  const items = ((data ?? []) as unknown[]).map((row) => {
    const p = row as Profile & { program?: Profile['program'] | Profile['program'][] };
    return {
      ...p,
      program: Array.isArray(p.program) ? p.program[0] : p.program,
    } as Profile;
  });

  return { items, totalCount: count ?? 0 };
}

export async function adminSetStudentSuspension(
  userId: string,
  suspend: boolean,
  reason: string
) {
  const client = requireSupabaseClient();
  const { error } = await client
    .from('profiles')
    .update({
      is_suspended: suspend,
      suspended_reason: suspend ? reason : null,
    })
    .eq('id', userId);

  if (error) throw new Error(error.message);

  const { data: userData } = await client.auth.getUser();
  await client.from('admin_audit_logs').insert({
    actor_id: userData.user?.id ?? null,
    action: suspend ? 'student_suspended' : 'student_unsuspended',
    entity_type: 'profiles',
    entity_id: userId,
    reason,
  });
}

export async function adminGrantPromotionalAccess(
  userId: string,
  durationDays: number,
  reason: string
) {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('admin_grant_promotional_access', {
    p_user_id: userId,
    p_duration_days: durationDays,
    p_reason: reason,
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function adminResetFreeAttemptOverride(userId: string, reason: string) {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('admin_reset_free_attempt_override', {
    p_user_id: userId,
    p_reason: reason,
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function adminFetchSubscriptions(page = 1, pageSize = 20) {
  const client = requireSupabaseClient();
  const from = (Math.max(1, page) - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data, count, error } = await client
    .from('subscriptions')
    .select(
      'id, user_id, plan_id, payment_id, source, status, starts_at, expires_at, revoked_at, revoke_reason, created_at, plan:plans(id, code, name, duration_days)',
      { count: 'exact' }
    )
    .order('created_at', { ascending: false })
    .range(from, to);

  if (error) throw new Error(error.message);
  const items = ((data ?? []) as unknown[]).map((row) => {
    const s = row as Subscription & { plan?: Subscription['plan'] | Subscription['plan'][] };
    return {
      ...s,
      plan: Array.isArray(s.plan) ? s.plan[0] : s.plan,
    } as Subscription;
  });

  return { items, totalCount: count ?? 0 };
}

export async function adminRevokeSubscription(subscriptionId: string, reason: string) {
  const client = requireSupabaseClient();
  const { error } = await client.rpc('admin_revoke_subscription', {
    p_subscription_id: subscriptionId,
    p_reason: reason,
  });
  if (error) throw new Error(error.message);
}

export async function adminFetchPayments(statusFilter: PaymentStatus | '' = '', page = 1, pageSize = 20) {
  const client = requireSupabaseClient();
  const from = (Math.max(1, page) - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = client
    .from('payments')
    .select(
      'id, user_id, plan_id, provider, merchant_reference, provider_transaction_id, amount_npr, currency, status, proof_file_path, payer_note, verified_by, verified_at, failure_reason, created_at, updated_at, plan:plans(id, code, name, price_npr, duration_days), profile:profiles!payments_user_id_fkey(id, full_name, email)',
      { count: 'exact' }
    )
    .order('created_at', { ascending: false })
    .range(from, to);

  if (statusFilter) {
    query = query.eq('status', statusFilter);
  }

  const { data, count, error } = await query;
  if (error) throw new Error(error.message);

  const items = ((data ?? []) as unknown[]).map((row) => {
    const p = row as Payment & {
      plan?: Payment['plan'] | Payment['plan'][];
      profile?: Payment['profile'] | Payment['profile'][];
    };
    return {
      ...p,
      amount_npr: Number(p.amount_npr),
      plan: Array.isArray(p.plan) ? p.plan[0] : p.plan,
      profile: Array.isArray(p.profile) ? p.profile[0] : p.profile,
    } as Payment;
  });

  return { items, totalCount: count ?? 0 };
}

export async function adminGetPaymentProofUrl(path: string): Promise<string> {
  const client = requireSupabaseClient();
  const { data, error } = await client.storage.from('payment-proofs').createSignedUrl(path, 300);
  if (error) throw new Error(error.message);
  return data.signedUrl;
}

export async function adminVerifyPayment(paymentId: string, reason: string) {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('admin_verify_payment', {
    p_payment_id: paymentId,
    p_reason: reason,
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function adminUpdatePaymentStatus(
  paymentId: string,
  status: 'rejected' | 'failed' | 'refunded',
  reason: string
) {
  const client = requireSupabaseClient();
  const { data, error } = await client.rpc('admin_update_payment_status', {
    p_payment_id: paymentId,
    p_status: status,
    p_reason: reason,
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function adminFetchAuditLogs(page = 1, pageSize = 30) {
  const client = requireSupabaseClient();
  const from = (Math.max(1, page) - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data, count, error } = await client
    .from('admin_audit_logs')
    .select('id, actor_id, action, entity_type, entity_id, old_values, new_values, reason, created_at', {
      count: 'exact',
    })
    .order('created_at', { ascending: false })
    .range(from, to);

  if (error) throw new Error(error.message);
  return { items: (data ?? []) as AdminAuditLog[], totalCount: count ?? 0 };
}

export async function adminFetchPlatformSettings() {
  const client = requireSupabaseClient();
  const { data, error } = await client
    .from('platform_settings')
    .select('key, value, description, is_public, updated_at')
    .order('key');
  if (error) throw new Error(error.message);
  return (data ?? []) as Array<{
    key: string;
    value: Record<string, unknown>;
    description: string | null;
    is_public: boolean;
    updated_at: string;
  }>;
}

export async function adminUpdatePlatformSetting(key: string, value: Record<string, unknown>) {
  const client = requireSupabaseClient();
  const { error } = await client
    .from('platform_settings')
    .update({ value })
    .eq('key', key);
  if (error) throw new Error(error.message);
}
