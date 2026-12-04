import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { SeoHead } from '@/components/seo/SeoHead';
import { Container } from '@/components/ui/Container';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { signInStudent } from '@/services/auth.service';
import { useAuth } from '@/features/auth/AuthContext';

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

function getSafeRedirect(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) {
    return '/dashboard';
  }
  return raw;
}

export function LoginPage() {
  const { isConfigured } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const verifiedBanner = searchParams.get('verified') === '1';
  const redirectTarget = getSafeRedirect(searchParams.get('redirect'));

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (values: LoginFormValues) => {
    setSubmitError(null);
    try {
      await signInStudent(values);
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to log in.');
    }
  };

  return (
    <Container className="py-12 sm:py-16">
      <SeoHead
        title="Student Login"
        description="Sign in to CEE Prep Nepal to access your free mock test, practice centre, and performance analytics."
        canonicalPath="/login"
        noIndex
      />

      <Card className="mx-auto max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">Log in to CEE Prep Nepal</CardTitle>
          <CardDescription>Access your mock tests, scores, and practice sessions.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {!isConfigured && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950">
              Supabase environment keys are not configured in <code>.env.local</code> yet.
            </div>
          )}

          {verifiedBanner && (
            <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              <span>Your email verification is complete. Sign in to continue.</span>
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
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="block text-sm font-medium text-slate-700">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-semibold text-medical-600 hover:text-medical-700"
                >
                  Forgot password?
                </Link>
              </div>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                {...register('password')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
              />
              {errors.password && (
                <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>
              )}
            </div>

            <Button type="submit" size="lg" isLoading={isSubmitting} className="w-full">
              Log in
            </Button>
          </form>

          <p className="text-center text-sm text-slate-600">
            New candidate?{' '}
            <Link to="/register" className="font-semibold text-medical-600 hover:text-medical-700">
              Create free account
            </Link>
          </p>
        </CardContent>
      </Card>
    </Container>
  );
}
