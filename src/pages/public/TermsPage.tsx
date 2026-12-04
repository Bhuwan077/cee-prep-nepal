import { SeoHead } from '@/components/seo/SeoHead';
import { Container } from '@/components/ui/Container';
import { OFFICIAL_DISCLAIMER, SUPPORT_EMAIL } from '@/lib/constants';

export function TermsPage() {
  return (
    <Container className="py-12 sm:py-16">
      <SeoHead
        title="Terms of Service, Payment & Refund Policy"
        description="Read the Terms of Service, Free Attempt Policy, Subscription Renewal Rules, Refund Conditions, and MEC Independence Disclaimer for CEE Prep Nepal."
        canonicalPath="/terms"
      />

      <article className="mx-auto max-w-4xl space-y-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-10">
        <header className="space-y-2 border-b border-slate-200 pb-6">
          <h1 className="text-3xl font-extrabold text-navy-800">
            Terms of Service, Payment &amp; Refund Policy
          </h1>
          <p className="text-xs text-slate-500">Effective Date: December 1, 2026</p>
        </header>

        <section className="space-y-2 text-sm leading-relaxed text-slate-700">
          <h2 className="text-lg font-bold text-navy-800">1. Educational Independence Disclaimer</h2>
          <p>{OFFICIAL_DISCLAIMER}</p>
          <p>
            Mock test scores and accuracy analytics calculated on CEE Prep Nepal are practice
            metrics only and do not represent official MEC percentiles, merit ranks, or seat
            eligibility.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-700">
          <h2 className="text-lg font-bold text-navy-800">2. Account &amp; Free Entitlement Rules</h2>
          <p>
            Each registered account is granted exactly one lifetime free full-length mock test
            attempt (200 MCQs, 180 minutes). Starting the test consumes the entitlement. Creating
            multiple accounts to bypass the free limitation, attempting unauthorized API access, or
            sharing paid accounts may result in account suspension.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-700">
          <h2 className="text-lg font-bold text-navy-800">3. Subscription Plans &amp; Payment Policy</h2>
          <p>
            Premium packages are priced in Nepalese Rupees (NPR): Monthly (NPR 200 / 30 days),
            Two-Month (NPR 350 / 60 days), and Six-Month (NPR 1,000 / 180 days). Subscriptions
            activate strictly after backend verification of payment amount, transaction reference,
            and settlement status.
          </p>
          <p>
            Renewals completed during an active subscription extend from your existing expiry date.
            Renewals completed after expiry begin from the new verification date. Historical test
            results remain viewable after expiry.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-700">
          <h2 className="text-lg font-bold text-navy-800">4. Refund Policy</h2>
          <p>
            Because digital mock tests and practice banks are delivered immediately upon activation,
            completed subscription periods are generally non-refundable once Premium practice has
            been accessed. Exceptions apply for verified duplicate charges, erroneous over-payments,
            or verified failed activations where funds were debited without granting access. Contact{' '}
            <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-medical-600 underline">
              {SUPPORT_EMAIL}
            </a>{' '}
            within 7 days with your payment reference.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-700">
          <h2 className="text-lg font-bold text-navy-800">5. Intellectual Property &amp; Content</h2>
          <p>
            Questions, explanations, and platform software belong to CEE Prep Nepal or their
            respective licensed contributors and may not be scraped, redistributed, or resold
            without written permission.
          </p>
        </section>
      </article>
    </Container>
  );
}
