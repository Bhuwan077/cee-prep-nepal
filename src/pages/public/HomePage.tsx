import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  FileCheck2,
  GraduationCap,
  HelpCircle,
  Lock,
  ShieldCheck,
  Target,
} from 'lucide-react';
import { SeoHead } from '@/components/seo/SeoHead';
import { Container } from '@/components/ui/Container';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import {
  EXAM_BLUEPRINT,
  FAQ_ITEMS,
  INITIAL_PRICING_CATALOG,
  OFFICIAL_DISCLAIMER,
} from '@/lib/constants';
import { formatNpr } from '@/lib/scoring';

const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Register & Select Target Program',
    description:
      'Create a student account and choose MBBS, BDS, or BSc Nursing. Your account includes one lifetime free 200-MCQ full mock test.',
  },
  {
    step: '02',
    title: 'Attempt Timed 180-Minute Exam',
    description:
      'Experience the MEC blueprint distribution with server-synced countdown timing, question palette navigation, and automatic answer saving.',
  },
  {
    step: '03',
    title: 'Review Score & Explanations',
    description:
      'Receive immediate server-verified scoring (+1 / -0.25), subject-wise accuracy breakdowns, and complete explanations after submission.',
  },
  {
    step: '04',
    title: 'Upgrade for Unlimited Practice',
    description:
      'Unlock unlimited mock tests, subject and topic drills, custom randomized sets, and weak-topic identification with a Premium plan.',
  },
] as const;

const PLATFORM_FEATURES = [
  {
    icon: Clock,
    title: 'Server-Authoritative 180-Min Timer',
    description:
      'Exam deadlines are tracked on the server so browser refreshes or brief disconnects never reset or corrupt your remaining time.',
  },
  {
    icon: FileCheck2,
    title: 'Auto-Save & Answer Recovery',
    description:
      'Every selected option and review flag is saved asynchronously to PostgreSQL with automatic recovery on reload.',
  },
  {
    icon: Target,
    title: 'Official MEC Blueprint Structure',
    description:
      'Mock examinations follow the 200-question common entrance distribution: Physics (50), Chemistry (50), Botany (40), Zoology (40), and MAT (20).',
  },
  {
    icon: BarChart3,
    title: 'Real Performance Analytics',
    description:
      'Track accuracy, negative-marking impact, subject trends, and weak topics computed directly from your verified attempt history.',
  },
  {
    icon: BookOpen,
    title: 'Post-Submission Explanations',
    description:
      'Answer keys remain locked during active tests and unlock after final submission with clear scientific explanations.',
  },
  {
    icon: Lock,
    title: 'Verified Free & Premium Entitlements',
    description:
      'Fair, transparent access rules with database-enforced attempt tracking and clearly disclosed NPR subscription pricing.',
  },
] as const;

export function HomePage() {
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'CEE Prep Nepal',
    description:
      'Independent medical entrance examination preparation platform for MEC CEE (MBBS, BDS, BSc Nursing) candidates in Nepal.',
  };

  return (
    <>
      <SeoHead
        title="CEE Prep Nepal — Medical Entrance Mock Tests & Practice (MBBS, BDS, BSc Nursing)"
        description="Prepare smarter for Nepal's MEC Common Entrance Examination (MECEE-BL) with 200-MCQ full-length mock tests, syllabus-aligned practice, and transparent analytics."
        canonicalPath="/"
        structuredData={structuredData}
      />

      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-white">
        <Container className="py-14 sm:py-20 lg:py-24">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <Badge tone="teal" icon={<GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />}>
                MECEE-BL Preparation &middot; MBBS, BDS &amp; BSc Nursing
              </Badge>
              <h1 className="text-3xl font-extrabold tracking-tight text-navy-800 sm:text-5xl sm:leading-tight">
                Prepare Smarter. Practice Better. Get CEE Ready.
              </h1>
              <p className="max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Practice with structured medical entrance mock tests, topic-wise MCQs, and detailed
                performance insights designed around Nepal&apos;s MEC CEE syllabus.
              </p>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <Link
                  to="/register"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-navy-800 px-6 py-3 text-base font-semibold text-white shadow-xs transition-colors hover:bg-navy-900"
                >
                  <span>Start Free Mock Test</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/pricing"
                  className="inline-flex min-h-12 items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3 text-base font-semibold text-navy-800 transition-colors hover:bg-slate-50"
                >
                  Explore Plans
                </Link>
              </div>
              <p className="flex items-start gap-2 text-xs text-slate-500">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" aria-hidden="true" />
                <span>{OFFICIAL_DISCLAIMER}</span>
              </p>
            </div>

            <div className="lg:col-span-5">
              <Card className="border-navy-100 bg-slate-50/70">
                <CardContent className="space-y-5 p-6">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                    <div>
                      <p className="text-xs font-semibold tracking-wider text-teal-700 uppercase">
                        Official Blueprint Summary
                      </p>
                      <h2 className="mt-1 text-lg font-bold text-navy-800">
                        MECEE-BL Full Mock Structure
                      </h2>
                    </div>
                    <Badge tone="primary">200 Marks</Badge>
                  </div>

                  <dl className="grid grid-cols-3 gap-3 text-center">
                    <div className="rounded-xl border border-slate-200 bg-white p-3">
                      <dt className="text-xs font-medium text-slate-500">Questions</dt>
                      <dd className="mt-1 text-xl font-bold text-navy-800">
                        {EXAM_BLUEPRINT.totalQuestions}
                      </dd>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-3">
                      <dt className="text-xs font-medium text-slate-500">Duration</dt>
                      <dd className="mt-1 text-xl font-bold text-navy-800">
                        {EXAM_BLUEPRINT.durationMinutes} min
                      </dd>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-3">
                      <dt className="text-xs font-medium text-slate-500">Wrong Answer</dt>
                      <dd className="mt-1 text-xl font-bold text-red-600">-0.25</dd>
                    </div>
                  </dl>

                  <div className="space-y-2">
                    {EXAM_BLUEPRINT.subjects.map((subject) => (
                      <div
                        key={subject.slug}
                        className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm"
                      >
                        <span className="font-medium text-slate-800">{subject.name}</span>
                        <span className="font-semibold text-navy-800">
                          {subject.questions} MCQs / {subject.marks} Marks
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-1 text-right">
                    <Link
                      to="/exam-pattern"
                      className="inline-flex items-center gap-1 text-sm font-semibold text-medical-600 hover:text-medical-700"
                    >
                      <span>View scoring formula &amp; rules</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </Container>
      </section>

      {/* Subjects Covered */}
      <section className="py-16">
        <Container>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-semibold text-teal-700 uppercase">Syllabus Coverage</p>
              <h2 className="mt-1 text-2xl font-bold text-navy-800 sm:text-3xl">
                Five Core Subjects Aligned to MEC CEE
              </h2>
            </div>
            <Link
              to="/syllabus"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-medical-600 hover:text-medical-700"
            >
              <span>Browse full syllabus topics</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {EXAM_BLUEPRINT.subjects.map((subject) => (
              <Card key={subject.slug} className="flex flex-col">
                <CardContent className="flex flex-1 flex-col justify-between gap-4 p-6">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-lg font-bold text-navy-800">{subject.name}</h3>
                      <Badge tone="neutral">{subject.questions} Questions</Badge>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-slate-600">{subject.summary}</p>
                  </div>
                  <Link
                    to="/syllabus"
                    className="text-sm font-semibold text-medical-600 hover:text-medical-700"
                  >
                    Inspect topics &rarr;
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </Container>
      </section>

      {/* How It Works */}
      <section className="border-y border-slate-200 bg-white py-16">
        <Container>
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-teal-700 uppercase">Workflow</p>
            <h2 className="mt-1 text-2xl font-bold text-navy-800 sm:text-3xl">
              How CEE Prep Nepal Works
            </h2>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-200 bg-slate-50/60 p-6"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-navy-800 text-sm font-bold text-white">
                  {item.step}
                </span>
                <h3 className="mt-4 text-base font-bold text-navy-800">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.description}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Platform Features */}
      <section className="py-16">
        <Container>
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-teal-700 uppercase">Built for Exam Reliability</p>
            <h2 className="mt-1 text-2xl font-bold text-navy-800 sm:text-3xl">
              Engineered Like a Serious Examination Platform
            </h2>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {PLATFORM_FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <Card key={feature.title}>
                  <CardContent className="p-6">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50 text-navy-800">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="mt-4 text-base font-bold text-navy-800">{feature.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {feature.description}
                    </p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </Container>
      </section>

      {/* Free vs Premium Comparison + Pricing */}
      <section className="border-y border-slate-200 bg-white py-16">
        <Container>
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold text-teal-700 uppercase">
              Transparent NPR Pricing
            </p>
            <h2 className="mt-1 text-2xl font-bold text-navy-800 sm:text-3xl">
              Start with One Free Mock Test, Upgrade When Ready
            </h2>
            <p className="mt-3 text-sm text-slate-600">
              All accounts keep permanent access to their historical results, even after a Premium
              subscription expires.
            </p>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-4">
            {INITIAL_PRICING_CATALOG.map((plan) => (
              <Card
                key={plan.code}
                className={
                  plan.highlighted
                    ? 'relative flex flex-col border-2 border-medical-600 shadow-md'
                    : 'flex flex-col'
                }
              >
                <CardContent className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-lg font-bold text-navy-800">{plan.name}</h3>
                      {plan.highlighted && <Badge tone="primary">Popular</Badge>}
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
                      to={plan.code === 'free' ? '/register' : '/pricing'}
                      className={
                        plan.highlighted
                          ? 'inline-flex min-h-10 w-full items-center justify-center rounded-lg bg-medical-600 px-4 py-2 text-sm font-semibold text-white hover:bg-medical-700'
                          : 'inline-flex min-h-10 w-full items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-navy-800 hover:bg-slate-50'
                      }
                    >
                      {plan.code === 'free' ? 'Start Free Attempt' : 'Choose Plan'}
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </Container>
      </section>

      {/* FAQ Preview */}
      <section className="py-16">
        <Container>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-semibold text-teal-700 uppercase">Common Questions</p>
              <h2 className="mt-1 text-2xl font-bold text-navy-800 sm:text-3xl">
                Frequently Asked Questions
              </h2>
            </div>
            <Link
              to="/faq"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-medical-600 hover:text-medical-700"
            >
              <span>See all FAQs</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {FAQ_ITEMS.slice(0, 4).map((item) => (
              <Card key={item.question}>
                <CardContent className="p-6">
                  <h3 className="flex items-start gap-2 text-base font-bold text-navy-800">
                    <HelpCircle
                      className="mt-0.5 h-5 w-5 shrink-0 text-medical-600"
                      aria-hidden="true"
                    />
                    <span>{item.question}</span>
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{item.answer}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </Container>
      </section>
    </>
  );
}
