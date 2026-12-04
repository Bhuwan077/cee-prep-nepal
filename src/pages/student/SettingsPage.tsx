import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { SeoHead } from '@/components/seo/SeoHead';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/features/auth/AuthContext';
import { updateAccountPassword } from '@/services/auth.service';

const passwordSchema = z
  .object({
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .regex(/[A-Za-z]/, 'Include at least one letter.')
      .regex(/[0-9]/, 'Include at least one number.'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

type PasswordFormValues = z.infer<typeof passwordSchema>;

export function SettingsPage() {
  const { profile, user, isPremium, activeSubscription } = useAuth();
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
  });

  const onSubmit = async (values: PasswordFormValues) => {
    setFeedback(null);
    try {
      await updateAccountPassword(values.password);
      reset();
      setFeedback({ type: 'success', text: 'Account password updated successfully.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update password.',
      });
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <SeoHead
        title="Account Settings"
        description="Manage security settings and password for your CEE Prep Nepal account."
        canonicalPath="/dashboard/settings"
        noIndex
      />

      <div>
        <h1 className="text-2xl font-bold text-navy-800">Account Settings</h1>
        <p className="mt-1 text-sm text-slate-600">Manage password and security preferences.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Membership &amp; Session Status</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-slate-700">
          <p>
            <strong>Account Email:</strong> {user?.email}
          </p>
          <p>
            <strong>Free Mock Entitlement:</strong>{' '}
            {profile?.free_mock_consumed_at
              ? `Consumed on ${new Date(profile.free_mock_consumed_at).toLocaleDateString()}`
              : 'Available (1 attempt remaining)'}
          </p>
          <p>
            <strong>Subscription:</strong>{' '}
            {isPremium && activeSubscription
              ? `Active until ${new Date(activeSubscription.expires_at).toLocaleDateString()}`
              : 'Free Tier'}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Change Password</CardTitle>
          <CardDescription>Use at least 8 characters including letters and numbers.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {feedback && (
            <div
              role="alert"
              className={
                feedback.type === 'success'
                  ? 'flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900'
                  : 'flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800'
              }
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div>
              <label htmlFor="newPassword" className="block text-sm font-medium text-slate-700">
                New Password
              </label>
              <input
                id="newPassword"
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
                htmlFor="confirmNewPassword"
                className="block text-sm font-medium text-slate-700"
              >
                Confirm New Password
              </label>
              <input
                id="confirmNewPassword"
                type="password"
                autoComplete="new-password"
                {...register('confirmPassword')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
              />
              {errors.confirmPassword && (
                <p className="mt-1 text-xs text-red-600">{errors.confirmPassword.message}</p>
              )}
            </div>

            <Button type="submit" isLoading={isSubmitting}>
              Update Password
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
