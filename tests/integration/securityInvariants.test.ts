import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(import.meta.dirname, '../..');

function readRepoFile(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), 'utf8');
}

describe('Database & Frontend Security Invariants', () => {
  const schemaSql = readRepoFile('supabase/migrations/0001_initial_schema.sql');
  const rlsSql = readRepoFile('supabase/migrations/0002_rls_policies.sql');
  const examRpcSql = readRepoFile('supabase/migrations/0003_exam_rpcs.sql');
  const paymentRpcSql = readRepoFile('supabase/migrations/0004_subscription_payment_rpcs.sql');

  it('enables Row Level Security on every one of the 16 required public tables', () => {
    const requiredTables = [
      'programs',
      'profiles',
      'subjects',
      'topics',
      'questions',
      'question_options',
      'tests',
      'test_questions',
      'attempts',
      'attempt_answers',
      'plans',
      'payments',
      'subscriptions',
      'admin_audit_logs',
      'promotional_access_logs',
      'platform_settings',
    ];

    for (const table of requiredTables) {
      expect(schemaSql).toContain(`CREATE TABLE public.${table}`);
      expect(rlsSql).toContain(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY`);
    }
  });

  it('enforces one free attempt and protects answer keys in RPCs', () => {
    expect(schemaSql).toContain('ux_attempts_one_free_per_user');
    expect(schemaSql).toContain('guard_profile_sensitive_columns');
    expect(examRpcSql).toContain('FREE_ATTEMPT_ALREADY_CONSUMED');
    expect(examRpcSql).toContain('RESULTS_LOCKED_UNTIL_SUBMISSION');
    // get_attempt_questions must not return is_correct or explanation columns in its JSON payload
    const getAttemptBlock = examRpcSql.slice(
      examRpcSql.indexOf('CREATE OR REPLACE FUNCTION public.get_attempt_questions'),
      examRpcSql.indexOf('CREATE OR REPLACE FUNCTION public.save_attempt_answer')
    );
    expect(getAttemptBlock).not.toContain('qo.is_correct');
    expect(getAttemptBlock).not.toContain('q.explanation');
  });

  it('protects payment verification against duplicate activation and amount tampering', () => {
    expect(paymentRpcSql).toContain('PAYMENT_AMOUNT_MISMATCH');
    expect(paymentRpcSql).toContain("IF v_payment.status = 'verified' THEN");
    expect(paymentRpcSql).toContain(
      'REVOKE EXECUTE ON FUNCTION public.activate_subscription_from_payment'
    );
  });

  it('never references service-role or gateway secret keys inside browser src/', () => {
    const srcFiles: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.(ts|tsx)$/.test(entry.name)) srcFiles.push(full);
      }
    };
    walk(path.join(ROOT, 'src'));

    for (const file of srcFiles) {
      const text = fs.readFileSync(file, 'utf8');
      expect(text).not.toContain('SUPABASE_SERVICE_ROLE_KEY');
      expect(text).not.toContain('ESEWA_SECRET_KEY');
      expect(text).not.toContain('KHALTI_SECRET_KEY');
    }
  });
});
