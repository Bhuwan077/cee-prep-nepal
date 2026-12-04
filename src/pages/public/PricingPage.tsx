import { Link } from 'react-router-dom';
import { CheckCircle2, Info } from 'lucide-react';
import { SeoHead } from '@/components/seo/SeoHead';
import { Container } from '@/components/ui/Container';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { INITIAL_PRICING_CATALOG } from '@/lib/constants';
import { formatNpr } from '@/lib/scoring';

export function PricingPage() {
  return (
    <Container className="py-12 sm:py-16">
      <SeoHead
        title="Pricing & Subscription Plans (NPR)"
        description="Compare CEE Prep Nepal Free and Premium subscription plans: Monthly (NPR 200), Two-Month (NPR 350), and Six-Month (NPR 1,000)."
        canonicalPath="/pricing"
      />

      <div className="mx-auto max-w-6xl space-y-10">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold text-teal-700 uppercase">Simple NPR Plans</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-navy-800 sm:text-4xl">
            Free &amp; Premium Access Plans
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
            Start with one full-length 200-question mock exam at NPR 0. Upgrade whenever you are
            ready for unlimited mocks, topic-wise drills, and detailed analytics.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {INITIAL_PRICING_CATALOG.map((plan) => (
            <Card
              key={plan.code}
              className={
                plan.highlighted
                  ? 'flex flex-col border-2 border-medical-600 shadow-md'
                  : 'flex flex-col'
              }
            >
              <CardContent className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-lg font-bold text-navy-800">{plan.name}</h2>
                    {plan.highlighted && <Badge tone="primary">Best Value</Badge>}
                  </div>
                  <p className="mt-3 text-3xl font-extrabold text-navy-800">
                    {formatNpr(plan.priceNpr)}
                  </p>
                  <p className="mt-1 text-xs font-medium text-slate-500">{plan.durationLabel}</p>
                  <p className="mt-3 text-sm text-slate-600">{plan.description}</p>
                  <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-teal-600"
                          aria-hidden="true"
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 pt-4">
                  <Link
                    to={plan.code === 'free' ? '/register' : '/dashboard/subscription'}
                    className={
                      plan.highlighted
                        ? 'inline-flex min-h-10 w-full items-center justify-center rounded-lg bg-medical-600 px-4 py-2 text-sm font-semibold text-white hover:bg-medical-700'
                        : 'inline-flex min-h-10 w-full items-center justify-center rounded-lg bg-navy-800 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-900'
                    }
                  >
                    {plan.code === 'free' ? 'Create Free Account' : 'Select Plan'}
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="bg-slate-50">
          <CardContent className="flex items-start gap-3 p-6 text-sm text-slate-700">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-medical-600" aria-hidden="true" />
            <div className="space-y-1.5">
              <h2 className="font-bold text-navy-800">Payment &amp; Renewal Policy</h2>
              <p>
                Pay securely via eSewa QR or Khalti QR from your student billing page.{' '}
                <strong>
                  Please write your Full Name and Registered Email ID in the payment remarks /
                  details during transfer
                </strong>{' '}
                so your payment can be verified accurately.
              </p>
              <p>
                Premium access begins strictly after server-side payment verification. Renewing
                while a subscription is active extends your expiry date from the current end date.
                Renewing after expiry starts from the new activation date. Historical test scores and
                explanations remain accessible even after expiry.
              </p>
              <p className="text-xs text-slate-500">
                See full <Link to="/terms" className="underline">Terms, Payment &amp; Refund Policy</Link>.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </Container>
  );
}
