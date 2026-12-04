import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { MailCheck, ShieldAlert, AlertCircle } from 'lucide-react';
import { useAuth } from '@/features/auth/AuthContext';
import { RouteFallback } from '@/components/feedback/RouteFallback';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { resendEmailVerification } from '@/services/auth.service';
import { useState } from 'react';
import { SUPPORT_EMAIL } from '@/lib/constants';

function SupabaseSetupWarning() {
  return (
    <div className="mx-auto max-w-xl p-6">
      <Card className="border-amber-200 bg-amber-50/70">
        <CardContent className="space-y-3 p-6 text-sm text-amber-950">
          <div className="flex items-center gap-2 font-bold">
            <AlertCircle className="h-5 w-5 text-amber-700" aria-hidden="true" />
            <span>Supabase Environment Not Configured</span>
          </div>
          <p>
            Configure <code className="rounded bg-amber-100 px-1 py-0.5">VITE_SUPABASE_URL</code>{' '}
            and <code className="rounded bg-amber-100 px-1 py-0.5">VITE_SUPABASE_ANON_KEY</code> in{' '}
            <code className="rounded bg-amber-100 px-1 py-0.5">.env.local</code> to enable student
            authentication and database features.
          </p>
          <Link to="/" className="inline-block font-semibold text-navy-800 underline">
            Return to Homepage
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}

export function ProtectedRoute() {
  const { isConfigured, isLoading, user, profile, isEmailVerified, signOut } = useAuth();
  const location = useLocation();
  const [resendState, setResendState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [resendMessage, setResendMessage] = useState('');

  if (!isConfigured) {
    return <SupabaseSetupWarning />;
  }

  if (isLoading) {
    return <RouteFallback />;
  }

  if (!user) {
    const redirect = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }

  if (profile?.is_suspended) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center p-6">
        <Card className="max-w-lg border-red-200 bg-red-50/60">
          <CardContent className="space-y-4 p-8 text-center">
            <ShieldAlert className="mx-auto h-10 w-10 text-red-600" aria-hidden="true" />
            <h1 className="text-xl font-bold text-navy-800">Account Suspended</h1>
            <p className="text-sm text-slate-700">
              {profile.suspended_reason ||
                'Your account has been suspended due to a policy or security violation.'}
            </p>
            <p className="text-xs text-slate-600">
              If you believe this is an error, contact{' '}
              <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold underline">
                {SUPPORT_EMAIL}
              </a>
              .
            </p>
            <Button variant="outline" onClick={() => void signOut()}>
              Sign out
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!isEmailVerified && user.email) {
    const handleResend = async () => {
      try {
        setResendState('sending');
        await resendEmailVerification(user.email!);
        setResendState('sent');
        setResendMessage(`Verification link resent to ${user.email}.`);
      } catch (err) {
        setResendState('error');
        setResendMessage(err instanceof Error ? err.message : 'Unable to resend email.');
      }
    };

    return (
      <div className="flex min-h-[70vh] items-center justify-center p-6">
        <Card className="max-w-lg">
          <CardContent className="space-y-4 p-8 text-center">
            <MailCheck className="mx-auto h-10 w-10 text-medical-600" aria-hidden="true" />
            <h1 className="text-xl font-bold text-navy-800">Verify Your Email Address</h1>
            <p className="text-sm text-slate-600">
              We sent a verification link to <strong>{user.email}</strong>. Verify your email to
              unlock your free mock exam and student dashboard.
            </p>
            {resendMessage && (
              <p
                className={
                  resendState === 'error'
                    ? 'text-xs font-medium text-red-600'
                    : 'text-xs font-medium text-emerald-700'
                }
              >
                {resendMessage}
              </p>
            )}
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Button
                variant="secondary"
                isLoading={resendState === 'sending'}
                onClick={handleResend}
              >
                Resend Verification Email
              </Button>
              <Button variant="outline" onClick={() => void signOut()}>
                Sign out
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <Outlet />;
}

export function PublicOnlyRoute() {
  const { isLoading, user, isEmailVerified } = useAuth();

  if (isLoading) {
    return <RouteFallback />;
  }

  if (user && isEmailVerified) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}

export function AdminRoute() {
  const { isConfigured, isLoading, user, profile, isAdmin } = useAuth();
  const location = useLocation();

  if (!isConfigured) {
    return <SupabaseSetupWarning />;
  }

  if (isLoading) {
    return <RouteFallback />;
  }

  if (!user) {
    const redirect = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }

  if (!profile) {
    return <RouteFallback />;
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center p-6">
        <Card className="max-w-md">
          <CardContent className="space-y-4 p-8 text-center">
            <ShieldAlert className="mx-auto h-10 w-10 text-red-600" aria-hidden="true" />
            <h1 className="text-xl font-bold text-navy-800">403 &mdash; Admin Access Required</h1>
            <p className="text-sm text-slate-600">
              Your account does not hold administrative privileges for this route.
            </p>
            <Link
              to="/dashboard"
              className="inline-flex min-h-10 items-center justify-center rounded-lg bg-navy-800 px-4 py-2 text-sm font-semibold text-white"
            >
              Go to Student Dashboard
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return <Outlet />;
}
