import { SeoHead } from '@/components/seo/SeoHead';
import { Container } from '@/components/ui/Container';
import { SUPPORT_EMAIL } from '@/lib/constants';

export function PrivacyPage() {
  return (
    <Container className="py-12 sm:py-16">
      <SeoHead
        title="Privacy Policy"
        description="How CEE Prep Nepal handles student account details, examination attempts, payment records, and minimal personal data."
        canonicalPath="/privacy"
      />

      <article className="mx-auto max-w-4xl space-y-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-10">
        <header className="space-y-2 border-b border-slate-200 pb-6">
          <h1 className="text-3xl font-extrabold text-navy-800">Privacy Policy</h1>
          <p className="text-xs text-slate-500">Effective Date: December 1, 2026</p>
        </header>

        <section className="space-y-2 text-sm leading-relaxed text-slate-700">
          <h2 className="text-lg font-bold text-navy-800">1. Data We Collect</h2>
          <p>
            We collect only the information required to operate your preparation account: your full
            name, email address, selected target entrance program (MBBS, BDS, or BSc Nursing), exam
            attempts and answers, and payment verification references.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-700">
          <h2 className="text-lg font-bold text-navy-800">2. How Data Is Used</h2>
          <p>
            Your academic data powers exam scoring, historical reviews, weak-topic practice
            recommendations, and entitlement verification. We do not sell student contact details or
            performance records to third-party advertisers.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-700">
          <h2 className="text-lg font-bold text-navy-800">3. Security &amp; Access Controls</h2>
          <p>
            All database records are protected with PostgreSQL Row Level Security (RLS), encrypted
            HTTPS transport, and strict role isolation so students cannot view other users&apos;
            attempts, private profiles, or payment records.
          </p>
        </section>

        <section className="space-y-2 text-sm leading-relaxed text-slate-700">
          <h2 className="text-lg font-bold text-navy-800">4. Account &amp; Data Requests</h2>
          <p>
            To request profile corrections or account closure inquiries, contact{' '}
            <a href={`mailto:${SUPPORT_EMAIL}`} className="font-semibold text-medical-600 underline">
              {SUPPORT_EMAIL}
            </a>
            . Note that free-attempt consumption safeguards may be retained against duplicate abuse.
          </p>
        </section>
      </article>
    </Container>
  );
}
