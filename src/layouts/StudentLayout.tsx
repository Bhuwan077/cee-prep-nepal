import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  BookOpen,
  History,
  BarChart3,
  CreditCard,
  User,
  Settings,
  Shield,
  LogOut,
  Menu,
  X,
  Crown,
} from 'lucide-react';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Badge } from '@/components/ui/Badge';
import { useAuth } from '@/features/auth/AuthContext';
import { cn } from '@/lib/cn';

const STUDENT_NAV = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/dashboard/mock-tests', label: 'Mock Tests', icon: FileText, end: false },
  { to: '/dashboard/practice', label: 'Practice Centre', icon: BookOpen, end: false },
  { to: '/dashboard/history', label: 'Attempt History', icon: History, end: false },
  { to: '/dashboard/analytics', label: 'Analytics', icon: BarChart3, end: false },
  { to: '/dashboard/subscription', label: 'Subscription', icon: CreditCard, end: false },
  { to: '/dashboard/profile', label: 'Profile', icon: User, end: false },
  { to: '/dashboard/settings', label: 'Settings', icon: Settings, end: false },
] as const;

export function StudentLayout() {
  const { profile, isPremium, isAdmin, signOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const navContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2">
          <Link to="/dashboard" onClick={() => setSidebarOpen(false)}>
            <BrandLogo variant="dark" />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close student navigation"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
          <p className="truncate font-semibold text-navy-800">
            {profile?.full_name || 'Student'}
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <Badge tone="neutral">{profile?.program?.name ?? 'MBBS'}</Badge>
            {isPremium ? (
              <Badge tone="teal" icon={<Crown className="h-3 w-3" aria-hidden="true" />}>
                Premium
              </Badge>
            ) : (
              <Badge tone="primary">Free Plan</Badge>
            )}
          </div>
        </div>

        <nav aria-label="Student dashboard navigation" className="space-y-1">
          {STUDENT_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-navy-800 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-navy-800'
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-slate-200 pt-4">
        {isAdmin && (
          <Link
            to="/admin"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center gap-2.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-semibold text-medical-700 hover:bg-blue-100"
          >
            <Shield className="h-4 w-4" aria-hidden="true" />
            <span>Admin Console</span>
          </Link>
        )}
        <button
          type="button"
          onClick={() => void handleSignOut()}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-red-50 hover:text-red-700 cursor-pointer"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{navContent}</div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-white shadow-xl">
            {navContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open student navigation"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link to="/dashboard">
            <BrandLogo variant="dark" />
          </Link>
          <span className="w-10" />
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
