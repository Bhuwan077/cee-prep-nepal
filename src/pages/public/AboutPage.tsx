import { Link } from 'react-router-dom';
import { ShieldCheck, BookOpenCheck, CheckCircle2 } from 'lucide-react';
import { SeoHead } from '@/components/seo/SeoHead';
import { Container } from '@/components/ui/Container';
import { Card, CardContent } from '@/components/ui/Card';
import { OFFICIAL_DISCLAIMER, TARGET_PROGRAMS } from '@/lib/constants';

export function AboutPage() {
  return (
    <Container className="py-12 sm:py-16">
      <SeoHead
        title="About CEE Prep Nepal"
        description="Learn about CEE Prep Nepal's mission to provide syllabus-aligned, affordable online mock examinations and practice tools for MBBS, BDS, and BSc Nursing candidates."
        canonicalPath="/about"
      />

      <div className="mx-auto max-w-4xl space-y-10">
        <div className="space-y-4">
          <p className="text-sm font-semibold text-teal-700 uppercase">About the Platform</p>
          <h1 className="text-3xl font-extrabold tracking-tight text-navy-800 sm:text-4xl">
            Focused, Reliable Preparation for Nepal&apos;s Medical Entrance Candidates
          </h1>
          <p className="text-base leading-relaxed text-slate-600">
            CEE Prep Nepal is an independent educational technology platform built specifically for
            candidates preparing for the Medical Education Commission (MEC) Bachelor Level Common
            Entrance Examination (MECEE-BL) across Nepal.
          </p>
        </div>

        <Card className="border-amber-200 bg-amber-50/70">
          <CardContent className="flex items-start gap-3 p-6">
            <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-amber-700" aria-hidden="true" />
            <div className="space-y-1 text-sm text-amber-950">
              <h2 className="font-bold">Official Non-Affiliation Notice</h2>
              <p>{OFFICIAL_DISCLAIMER}</p>
            </div>
          </CardContent>
        </Card>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardContent className="space-y-3 p-6">
              <BookOpenCheck className="h-6 w-6 text-medical-600" aria-hidden="true" />
              <h2 className="text-lg font-bold text-navy-800">Why We Built This Platform</h2>
              <p className="text-sm leading-relaxed text-slate-600">
                Many aspiring medical students across Nepal rely on scattered PDFs or unverified
                quizzes that omit negative marking, real timing constraints, or topic-level
                analytics. CEE Prep Nepal pairs realistic 200-question simulations with transparent,
                affordable NPR plans.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-3 p-6">
              <h2 className="text-lg font-bold text-navy-800">Supported Entrance Programs</h2>
              <ul className="space-y-2.5 text-sm text-slate-700">
                {TARGET_PROGRAMS.map((program) => (
                  <li key={program.code} className="flex items-start gap-2">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-teal-600"
                      aria-hidden="true"
                    />
                    <span>
                      <strong className="text-navy-800">{program.name}</strong> &mdash;{' '}
                      {program.fullTitle}
                    </span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            to="/register"
            className="inline-flex min-h-10 items-center justify-center rounded-lg bg-navy-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-900"
          >
            Start Free Mock Test
          </Link>
          <Link
            to="/syllabus"
            className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-navy-800 hover:bg-slate-50"
          >
            Inspect Official Syllabus Outline
          </Link>
        </div>
      </div>
    </Container>
  );
}
