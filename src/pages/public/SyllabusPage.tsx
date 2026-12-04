import { Link } from 'react-router-dom';
import { BookOpen, ExternalLink } from 'lucide-react';
import { SeoHead } from '@/components/seo/SeoHead';
import { Container } from '@/components/ui/Container';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { EXAM_BLUEPRINT } from '@/lib/constants';

export function SyllabusPage() {
  return (
    <Container className="py-12 sm:py-16">
      <SeoHead
        title="MEC CEE Syllabus (MBBS, BDS, BSc Nursing)"
        description="Subject-wise MEC Bachelor Level Common Entrance Examination (MECEE-BL) syllabus covering Physics, Chemistry, Botany, Zoology, and Mental Agility Test."
        canonicalPath="/syllabus"
      />

      <div className="mx-auto max-w-5xl space-y-8">
        <div className="space-y-3">
          <p className="text-sm font-semibold text-teal-700 uppercase">Curriculum Reference</p>
          <h1 className="text-3xl font-extrabold tracking-tight text-navy-800 sm:text-4xl">
            MECEE-BL Subject-Wise Syllabus Outline
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
            The common medical entrance examination for MBBS, BDS, and BSc Nursing follows the
            National Examination Board (NEB) Grade 11 and 12 Science curriculum plus Mental Agility
            Test (MAT) as structured by the Medical Education Commission (MEC).
          </p>
          <p className="text-xs text-slate-500">
            Always verify official annual notices and full PDF topic updates directly on{' '}
            <a
              href="https://mec.gov.np"
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-1 font-semibold text-medical-600 underline"
            >
              <span>mec.gov.np</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
            .
          </p>
        </div>

        <div className="space-y-6">
          {EXAM_BLUEPRINT.subjects.map((subject) => (
            <Card key={subject.slug}>
              <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2.5">
                  <BookOpen className="h-5 w-5 text-navy-800" aria-hidden="true" />
                  <CardTitle>{subject.name}</CardTitle>
                </div>
                <Badge tone="primary">
                  {subject.questions} Questions / {subject.marks} Marks
                </Badge>
              </CardHeader>
              <CardContent>
                <ul className="grid gap-2.5 text-sm text-slate-700 sm:grid-cols-2">
                  {subject.topics.map((topic) => (
                    <li
                      key={topic}
                      className="rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5"
                    >
                      {topic}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            to="/exam-pattern"
            className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-navy-800 hover:bg-slate-50"
          >
            View Marking Scheme
          </Link>
          <Link
            to="/register"
            className="inline-flex min-h-10 items-center justify-center rounded-lg bg-navy-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-900"
          >
            Try Free 200-Question Mock Test
          </Link>
        </div>
      </div>
    </Container>
  );
}
