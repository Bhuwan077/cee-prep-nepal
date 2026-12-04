import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, MailCheck } from 'lucide-react';
import { SeoHead } from '@/components/seo/SeoHead';
import { Container } from '@/components/ui/Container';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { TARGET_PROGRAMS } from '@/lib/constants';
import { signUpStudent } from '@/services/auth.service';
import { useAuth } from '@/features/auth/AuthContext';

const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Enter your full name (at least 2 characters).'),
    email: z.string().trim().email('Enter a valid email address.'),
    targetProgramCode: z.enum(['MBBS', 'BDS', 'BSC_NURSING']),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .regex(/[A-Za-z]/, 'Include at least one letter.')
      .regex(/[0-9]/, 'Include at least one number.'),
    confirmPassword: z.string(),
    acceptTerms: z.boolean().refine((val) => val, {
      message: 'You must accept the Terms of Service and Privacy Policy.',
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const { isConfigured } = useAuth();
  const navigate = useNavigate();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [verificationEmail, setVerificationEmail] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      targetProgramCode: 'MBBS',
      acceptTerms: false,
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setSubmitError(null);
    try {
      const result = await signUpStudent({
        fullName: values.fullName,
        email: values.email,
        password: values.password,
        targetProgramCode: values.targetProgramCode,
      });

      if (result.session) {
        navigate('/dashboard', { replace: true });
        return;
      }
      setVerificationEmail(values.email.trim().toLowerCase());
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Registration failed.');
    }
  };

  if (verificationEmail) {
    return (
      <Container className="py-12 sm:py-16">
        <SeoHead
          title="Verify Your Email"
          description="Check your inbox to verify your CEE Prep Nepal student account."
          canonicalPath="/register"
          noIndex
        />
        <Card className="mx-auto max-w-md">
          <CardContent className="space-y-4 p-8 text-center">
            <MailCheck className="mx-auto h-12 w-12 text-teal-600" aria-hidden="true" />
            <h1 className="text-2xl font-bold text-navy-800">Check Your Inbox</h1>
            <p className="text-sm text-slate-600">
              We sent a verification email to <strong>{verificationEmail}</strong>. Open the link
              in that email to activate your account and unlock your free 200-question mock test.
            </p>
            <Link
              to="/login"
              className="inline-flex min-h-10 items-center justify-center rounded-lg bg-navy-800 px-5 py-2 text-sm font-semibold text-white"
            >
              Proceed to Login
            </Link>
          </CardContent>
        </Card>
      </Container>
    );
  }

  return (
    <Container className="py-12 sm:py-16">
      <SeoHead
        title="Create Student Account"
        description="Register for CEE Prep Nepal to take your one-time free full-length MECEE-BL mock examination."
        canonicalPath="/register"
        noIndex
      />

      <Card className="mx-auto max-w-lg">
        <CardHeader>
          <CardTitle className="text-2xl">Create Student Account</CardTitle>
          <CardDescription>
            Includes one lifetime free 200-MCQ full-length mock test with detailed explanations.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {!isConfigured && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950">
              Supabase environment keys are not configured in <code>.env.local</code> yet.
            </div>
          )}

          {submitError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              <span>{submitError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div>
              <label htmlFor="fullName" className="block text-sm font-medium text-slate-700">
                Full Name
              </label>
              <input
                id="fullName"
                type="text"
                autoComplete="name"
                {...register('fullName')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
                placeholder="Sita Adhikari"
              />
              {errors.fullName && (
                <p className="mt-1 text-xs text-red-600">{errors.fullName.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-slate-700">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                {...register('email')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
                placeholder="student@example.com"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="targetProgramCode"
                className="block text-sm font-medium text-slate-700"
              >
                Target Entrance Program
              </label>
              <select
                id="targetProgramCode"
                {...register('targetProgramCode')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
              >
                {TARGET_PROGRAMS.map((program) => (
                  <option key={program.code} value={program.code}>
                    {program.name} &mdash; {program.fullTitle}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-slate-700">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  {...register('password')}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
                />
                {errors.password && (
                  <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="confirmPassword"
                  className="block text-sm font-medium text-slate-700"
                >
                  Confirm Password
                </label>
                <input
                  id="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  {...register('confirmPassword')}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
                />
                {errors.confirmPassword && (
                  <p className="mt-1 text-xs text-red-600">{errors.confirmPassword.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <label className="flex items-start gap-2.5 text-xs text-slate-600">
                <input
                  type="checkbox"
                  {...register('acceptTerms')}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300"
                />
                <span>
                  I agree to the{' '}
                  <Link to="/terms" className="font-semibold text-medical-600 underline">
                    Terms &amp; Refund Policy
                  </Link>{' '}
                  and{' '}
                  <Link to="/privacy" className="font-semibold text-medical-600 underline">
                    Privacy Policy
                  </Link>
                  , and understand that only one free full mock attempt is permitted per account.
                </span>
              </label>
              {errors.acceptTerms && (
                <p className="text-xs text-red-600">{errors.acceptTerms.message}</p>
              )}
            </div>

            <Button type="submit" size="lg" isLoading={isSubmitting} className="w-full">
              Create Free Account
            </Button>
          </form>

          <p className="text-center text-sm text-slate-600">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-medical-600 hover:text-medical-700">
              Log in
            </Link>
          </p>
        </CardContent>
      </Card>
    </Container>
  );
}
