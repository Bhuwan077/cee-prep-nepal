import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { SeoHead } from '@/components/seo/SeoHead';
import { Container } from '@/components/ui/Container';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { sendPasswordResetEmail } from '@/services/auth.service';

const forgotSchema = z.object({
  email: z.string().trim().email('Enter your registered email address.'),
});

type ForgotValues = z.infer<typeof forgotSchema>;

export function ForgotPasswordPage() {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sentEmail, setSentEmail] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotValues>({
    resolver: zodResolver(forgotSchema),
  });

  const onSubmit = async (values: ForgotValues) => {
    setErrorMessage(null);
    try {
      await sendPasswordResetEmail(values.email);
      setSentEmail(values.email.trim().toLowerCase());
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to send reset link.');
    }
  };

  return (
    <Container className="py-12 sm:py-16">
      <SeoHead
        title="Forgot Password"
        description="Request a password recovery email for your CEE Prep Nepal account."
        canonicalPath="/forgot-password"
        noIndex
      />

      <Card className="mx-auto max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">Reset Your Password</CardTitle>
          <CardDescription>
            Enter your registered email address and we will send a password recovery link.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          {sentEmail ? (
            <div className="space-y-4">
              <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
                  aria-hidden="true"
                />
                <span>
                  If an account exists for <strong>{sentEmail}</strong>, a password reset link has
                  been sent.
                </span>
              </div>
              <Link
                to="/login"
                className="inline-flex min-h-10 w-full items-center justify-center rounded-lg border border-slate-300 text-sm font-semibold text-navy-800"
              >
                Back to Login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-slate-700">
                  Registered Email
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  {...register('email')}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
                )}
              </div>

              <Button type="submit" size="lg" isLoading={isSubmitting} className="w-full">
                Send Recovery Email
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </Container>
  );
}
