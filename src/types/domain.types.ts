export type ProgramCode = 'MBBS' | 'BDS' | 'BSC_NURSING';
export type UserRole = 'student' | 'admin';
export type DifficultyLevel = 'easy' | 'medium' | 'hard';
export type CognitiveLevel = 'recall' | 'understanding' | 'application';
export type QuestionStatus = 'draft' | 'pending_review' | 'approved' | 'published' | 'archived';
export type OptionLabel = 'A' | 'B' | 'C' | 'D';
export type TestType = 'free_mock' | 'premium_mock';
export type AttemptMode = 'free_mock' | 'premium_mock' | 'practice';
export type AttemptStatus = 'in_progress' | 'submitted' | 'auto_submitted' | 'abandoned';
export type PlanCode = 'monthly' | 'two_month' | 'six_month';
export type PaymentProvider =
  | 'manual_bank'
  | 'manual_qr'
  | 'esewa_qr'
  | 'khalti_qr'
  | 'esewa'
  | 'khalti';
export type PaymentStatus = 'pending' | 'submitted' | 'verified' | 'failed' | 'rejected' | 'refunded';
export type SubscriptionStatus = 'active' | 'expired' | 'revoked';

export interface Program {
  id: string;
  code: ProgramCode;
  name: string;
  description: string | null;
  is_active: boolean;
  display_order: number;
}

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  target_program_id: string;
  role: UserRole;
  is_suspended: boolean;
  suspended_reason: string | null;
  free_mock_consumed_at: string | null;
  free_mock_attempt_id: string | null;
  created_at: string;
  updated_at: string;
  program?: Program;
}

export interface Subject {
  id: string;
  slug: string;
  name: string;
  blueprint_question_count: number;
  blueprint_marks: number;
  description: string | null;
  display_order: number;
  is_active: boolean;
}

export interface Topic {
  id: string;
  subject_id: string;
  name: string;
  slug: string;
  syllabus_unit: string | null;
  display_order: number;
  is_active: boolean;
}

export interface QuestionOption {
  id: string;
  question_id: string;
  option_label: OptionLabel;
  option_text: string;
  is_correct?: boolean;
  display_order: number;
}

export interface Question {
  id: string;
  subject_id: string;
  topic_id: string;
  subtopic: string | null;
  question_text: string;
  image_path: string | null;
  explanation?: string;
  difficulty: DifficultyLevel;
  cognitive_level: CognitiveLevel;
  source_reference: string | null;
  status: QuestionStatus;
  created_by: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
  options?: QuestionOption[];
  subject?: Pick<Subject, 'id' | 'name' | 'slug'>;
  topic?: Pick<Topic, 'id' | 'name' | 'slug'>;
}

export interface TestRecord {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  test_type: TestType;
  duration_minutes: number;
  total_questions: number;
  total_marks: number;
  correct_mark: number;
  negative_mark: number;
  blueprint_config: Record<string, number>;
  is_published: boolean;
  published_at: string | null;
  created_at: string;
}

export interface SubjectBreakdownItem {
  subject_id: string;
  subject_name: string;
  subject_slug: string;
  total_questions: number;
  correct_count: number;
  incorrect_count: number;
  unanswered_count: number;
  score: number;
  max_score: number;
  accuracy_percent: number | null;
}

export interface TopicBreakdownItem {
  topic_id: string;
  topic_name: string;
  subject_name: string;
  total_questions: number;
  correct_count: number;
  incorrect_count: number;
  unanswered_count: number;
  accuracy_percent: number | null;
}

export interface Attempt {
  id: string;
  user_id: string;
  test_id: string | null;
  attempt_mode: AttemptMode;
  practice_config: Record<string, unknown> | null;
  status: AttemptStatus;
  started_at: string;
  expires_at: string | null;
  submitted_at: string | null;
  time_spent_seconds: number;
  total_questions: number;
  correct_count: number;
  incorrect_count: number;
  unanswered_count: number;
  score: number;
  max_score: number;
  accuracy_percent: number | null;
  subject_breakdown: SubjectBreakdownItem[];
  topic_breakdown: TopicBreakdownItem[];
  is_free_entitlement_attempt: boolean;
  created_at: string;
  test?: Pick<TestRecord, 'id' | 'title' | 'test_type'> | null;
}

export interface Plan {
  id: string;
  code: PlanCode;
  name: string;
  description: string | null;
  price_npr: number;
  duration_days: number;
  features: string[];
  is_active: boolean;
  display_order: number;
}

export interface Subscription {
  id: string;
  user_id: string;
  plan_id: string | null;
  payment_id: string | null;
  source: 'payment' | 'promotional' | 'admin_adjustment';
  status: SubscriptionStatus;
  starts_at: string;
  expires_at: string;
  revoked_at: string | null;
  revoke_reason: string | null;
  created_at: string;
  plan?: Pick<Plan, 'id' | 'code' | 'name' | 'duration_days'> | null;
}

export interface Payment {
  id: string;
  user_id: string;
  plan_id: string;
  provider: PaymentProvider;
  merchant_reference: string;
  provider_transaction_id: string | null;
  amount_npr: number;
  currency: 'NPR';
  status: PaymentStatus;
  proof_file_path: string | null;
  payer_note: string | null;
  verified_by: string | null;
  verified_at: string | null;
  failure_reason: string | null;
  created_at: string;
  updated_at: string;
  plan?: Pick<Plan, 'id' | 'code' | 'name' | 'price_npr' | 'duration_days'>;
  profile?: Pick<Profile, 'id' | 'full_name' | 'email'>;
}

export interface AdminAuditLog {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  old_values: Record<string, unknown> | null;
  new_values: Record<string, unknown> | null;
  reason: string | null;
  created_at: string;
}
