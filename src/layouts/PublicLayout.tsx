import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, X, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Container } from '@/components/ui/Container';
import { OFFICIAL_DISCLAIMER, SUPPORT_EMAIL } from '@/lib/constants';
import { cn } from '@/lib/cn';

const NAV_LINKS = [
  { to: '/syllabus', label: 'Syllabus' },
  { to: '/exam-pattern', label: 'Exam Pattern' },
  { to: '/pricing', label: 'Pricing' },
  { to: '/faq', label: 'FAQ' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
] as const;

export function PublicLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-800">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-navy-800 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <Container className="flex h-16 items-center justify-between gap-4">
          <Link to="/" aria-label="CEE Prep Nepal Home" className="shrink-0">
            <BrandLogo variant="dark" />
          </Link>

          <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-navy-50 text-navy-800'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-navy-800'
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden items-center gap-3 lg:flex">
            <Link
              to="/login"
              className="rounded-lg px-3.5 py-2 text-sm font-semibold text-navy-800 transition-colors hover:bg-slate-100"
            >
              Log in
            </Link>
            <Link
              to="/register"
              className="inline-flex min-h-10 items-center justify-center rounded-lg bg-navy-800 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-navy-900"
            >
              Start Free Mock Test
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-primary-nav"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 lg:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </Container>

        {mobileMenuOpen && (
          <div
            id="mobile-primary-nav"
            className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden"
          >
            <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
              {NAV_LINKS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      'rounded-lg px-3 py-2.5 text-sm font-medium',
                      isActive ? 'bg-navy-50 text-navy-800' : 'text-slate-700 hover:bg-slate-100'
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <div className="mt-3 flex flex-col gap-2 border-t border-slate-200 pt-3">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-navy-800"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex min-h-10 items-center justify-center rounded-lg bg-navy-800 px-4 py-2 text-sm font-semibold text-white"
                >
                  Start Free Mock Test
                </Link>
              </div>
            </nav>
          </div>
        )}
      </header>

      <main id="main-content" className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-navy-900 text-slate-200">
        <Container className="py-12">
          <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-4">
              <BrandLogo variant="light" showTagline />
              <p className="text-sm leading-relaxed text-slate-300">
                Structured online practice for Nepal&apos;s medical entrance examination covering
                MBBS, BDS, and BSc Nursing candidates.
              </p>
            </div>

            <div>
              <h2 className="text-sm font-semibold tracking-wider text-white uppercase">
                Examination
              </h2>
              <ul className="mt-3 space-y-2.5 text-sm text-slate-300">
                <li>
                  <Link to="/syllabus" className="hover:text-white">
                    MEC CEE Syllabus
                  </Link>
                </li>
                <li>
                  <Link to="/exam-pattern" className="hover:text-white">
                    Exam Pattern &amp; Marking
                  </Link>
                </li>
                <li>
                  <Link to="/pricing" className="hover:text-white">
                    Free &amp; Premium Plans
                  </Link>
                </li>
                <li>
                  <Link to="/register" className="hover:text-white">
                    Start Free Mock Test
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="text-sm font-semibold tracking-wider text-white uppercase">
                Platform
              </h2>
              <ul className="mt-3 space-y-2.5 text-sm text-slate-300">
                <li>
                  <Link to="/about" className="hover:text-white">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link to="/faq" className="hover:text-white">
                    Frequently Asked Questions
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="hover:text-white">
                    Contact &amp; Support
                  </Link>
                </li>
                <li>
                  <a href={`mailto:${SUPPORT_EMAIL}`} className="hover:text-white">
                    {SUPPORT_EMAIL}
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="text-sm font-semibold tracking-wider text-white uppercase">
                Legal &amp; Policies
              </h2>
              <ul className="mt-3 space-y-2.5 text-sm text-slate-300">
                <li>
                  <Link to="/terms" className="hover:text-white">
                    Terms, Payment &amp; Refund Policy
                  </Link>
                </li>
                <li>
                  <Link to="/privacy" className="hover:text-white">
                    Privacy Policy
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 rounded-xl border border-navy-700 bg-navy-800/70 p-4">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-teal-400" aria-hidden="true" />
              <p className="text-xs leading-relaxed text-slate-300">
                <strong className="font-semibold text-white">Independence Disclaimer:</strong>{' '}
                {OFFICIAL_DISCLAIMER}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-col items-start justify-between gap-2 border-t border-navy-700 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center">
            <p>&copy; {new Date().getFullYear()} CEE Prep Nepal. All rights reserved.</p>
            <p>Currency: Nepalese Rupees (NPR) &middot; Language: English</p>
          </div>
        </Container>
      </footer>
    </div>
  );
}
