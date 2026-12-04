import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { AdminRoute, ProtectedRoute } from '@/components/navigation/RouteGuards';
import * as AuthModule from '@/features/auth/AuthContext';

describe('Authentication Forms & Route Guards', () => {
  it('validates invalid login inputs before calling auth service', async () => {
    vi.spyOn(AuthModule, 'useAuth').mockReturnValue({
      isConfigured: true,
      isLoading: false,
      session: null,
      user: null,
      profile: null,
      activeSubscription: null,
      isAdmin: false,
      isPremium: false,
      isEmailVerified: false,
      authError: null,
      refreshProfile: vi.fn(),
      signOut: vi.fn(),
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: /Log in/i }));
    expect(await screen.findByText(/Enter a valid email address\./i)).toBeInTheDocument();
  });

  it('requires password match and terms acceptance on student registration', async () => {
    vi.spyOn(AuthModule, 'useAuth').mockReturnValue({
      isConfigured: true,
      isLoading: false,
      session: null,
      user: null,
      profile: null,
      activeSubscription: null,
      isAdmin: false,
      isPremium: false,
      isEmailVerified: false,
      authError: null,
      refreshProfile: vi.fn(),
      signOut: vi.fn(),
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <RegisterPage />
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/Full Name/i), 'Sita Sharma');
    await user.type(screen.getByLabelText(/Email Address/i), 'sita@example.com');
    await user.type(screen.getByLabelText(/^Password$/i), 'Password123');
    await user.type(screen.getByLabelText(/Confirm Password/i), 'Different123');
    await user.click(screen.getByRole('button', { name: /Create Free Account/i }));

    expect(await screen.findByText(/Passwords do not match\./i)).toBeInTheDocument();
    expect(
      screen.getByText(/You must accept the Terms of Service and Privacy Policy\./i)
    ).toBeInTheDocument();
  });

  it('blocks unauthenticated users from protected dashboard routes', () => {
    vi.spyOn(AuthModule, 'useAuth').mockReturnValue({
      isConfigured: true,
      isLoading: false,
      session: null,
      user: null,
      profile: null,
      activeSubscription: null,
      isAdmin: false,
      isPremium: false,
      isEmailVerified: false,
      authError: null,
      refreshProfile: vi.fn(),
      signOut: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route path="/login" element={<div>Login Destination</div>} />
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<div>Private Student Dashboard</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText('Login Destination')).toBeInTheDocument();
    expect(screen.queryByText('Private Student Dashboard')).not.toBeInTheDocument();
  });

  it('denies non-admin students access to /admin routes', () => {
    vi.spyOn(AuthModule, 'useAuth').mockReturnValue({
      isConfigured: true,
      isLoading: false,
      session: { access_token: 'tok' } as never,
      user: { id: 'u1', email: 'student@example.com', email_confirmed_at: '2026-01-01' } as never,
      profile: {
        id: 'u1',
        full_name: 'Student One',
        email: 'student@example.com',
        target_program_id: 'p1',
        role: 'student',
        is_suspended: false,
        suspended_reason: null,
        free_mock_consumed_at: null,
        free_mock_attempt_id: null,
        created_at: '2026-01-01',
        updated_at: '2026-01-01',
      },
      activeSubscription: null,
      isAdmin: false,
      isPremium: false,
      isEmailVerified: true,
      authError: null,
      refreshProfile: vi.fn(),
      signOut: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<div>Secret Admin Console</div>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByText(/403 — Admin Access Required/i)).toBeInTheDocument();
    expect(screen.queryByText('Secret Admin Console')).not.toBeInTheDocument();
  });
});
