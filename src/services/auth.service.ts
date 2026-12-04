import { requireSupabaseClient } from '@/services/supabaseClient';
import type { Profile, Program, ProgramCode, Subscription } from '@/types/domain.types';

export interface SignUpInput {
  fullName: string;
  email: string;
  password: string;
  targetProgramCode: ProgramCode;
}

export interface SignInInput {
  email: string;
  password: string;
}

export async function signUpStudent(input: SignUpInput) {
  const client = requireSupabaseClient();
  const redirectTo = `${window.location.origin}/login?verified=1`;

  const { data, error } = await client.auth.signUp({
    email: input.email.trim().toLowerCase(),
    password: input.password,
    options: {
      emailRedirectTo: redirectTo,
      data: {
        full_name: input.fullName.trim(),
        target_program_code: input.targetProgramCode,
      },
    },
  });

  if (error) {
    throw new Error(error.message);
  }
  return data;
}

export async function signInStudent(input: SignInInput) {
  const client = requireSupabaseClient();
  const { data, error } = await client.auth.signInWithPassword({
    email: input.email.trim().toLowerCase(),
    password: input.password,
  });

  if (error) {
    throw new Error(error.message);
  }
  return data;
}

export async function signOutCurrentUser() {
  const client = requireSupabaseClient();
  const { error } = await client.auth.signOut();
  if (error) {
    throw new Error(error.message);
  }
}

export async function sendPasswordResetEmail(email: string) {
  const client = requireSupabaseClient();
  const redirectTo = `${window.location.origin}/reset-password`;
  const { error } = await client.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
    redirectTo,
  });

  if (error) {
    throw new Error(error.message);
  }
}

export async function updateAccountPassword(newPassword: string) {
  const client = requireSupabaseClient();
  const { error } = await client.auth.updateUser({
    password: newPassword,
  });
  if (error) {
    throw new Error(error.message);
  }
}

export async function resendEmailVerification(email: string) {
  const client = requireSupabaseClient();
  const { error } = await client.auth.resend({
    type: 'signup',
    email: email.trim().toLowerCase(),
    options: {
      emailRedirectTo: `${window.location.origin}/login?verified=1`,
    },
  });
  if (error) {
    throw new Error(error.message);
  }
}

export async function fetchActivePrograms(): Promise<Program[]> {
  const client = requireSupabaseClient();
  const { data, error } = await client
    .from('programs')
    .select('id, code, name, description, is_active, display_order')
    .eq('is_active', true)
    .order('display_order', { ascending: true });

  if (error) {
    throw new Error(error.message);
  }
  return (data ?? []) as Program[];
}

export async function fetchProfileWithSubscription(userId: string): Promise<{
  profile: Profile | null;
  activeSubscription: Subscription | null;
}> {
  const client = requireSupabaseClient();

  const { data: profileData, error: profileError } = await client
    .from('profiles')
    .select(
      'id, full_name, email, target_program_id, role, is_suspended, suspended_reason, free_mock_consumed_at, free_mock_attempt_id, created_at, updated_at, program:programs(id, code, name, description, is_active, display_order)'
    )
    .eq('id', userId)
    .maybeSingle();

  if (profileError) {
    throw new Error(profileError.message);
  }

  const nowIso = new Date().toISOString();
  const { data: subData, error: subError } = await client
    .from('subscriptions')
    .select(
      'id, user_id, plan_id, payment_id, source, status, starts_at, expires_at, revoked_at, revoke_reason, created_at, plan:plans(id, code, name, duration_days)'
    )
    .eq('user_id', userId)
    .eq('status', 'active')
    .lte('starts_at', nowIso)
    .gt('expires_at', nowIso)
    .order('expires_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (subError) {
    throw new Error(subError.message);
  }

  const normalizedProfile = profileData
    ? ({
        ...profileData,
        program: Array.isArray(profileData.program)
          ? profileData.program[0]
          : profileData.program,
      } as Profile)
    : null;

  const normalizedSub = subData
    ? ({
        ...subData,
        plan: Array.isArray(subData.plan) ? subData.plan[0] : subData.plan,
      } as Subscription)
    : null;

  return {
    profile: normalizedProfile,
    activeSubscription: normalizedSub,
  };
}

export async function updateStudentProfile(
  userId: string,
  updates: { full_name: string; target_program_id: string }
) {
  const client = requireSupabaseClient();
  const { error } = await client
    .from('profiles')
    .update({
      full_name: updates.full_name.trim(),
      target_program_id: updates.target_program_id,
    })
    .eq('id', userId);

  if (error) {
    throw new Error(error.message);
  }
}
