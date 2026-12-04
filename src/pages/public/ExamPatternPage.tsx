import { Link } from 'react-router-dom';
import { Calculator, AlertCircle } from 'lucide-react';
import { SeoHead } from '@/components/seo/SeoHead';
import { Container } from '@/components/ui/Container';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { EXAM_BLUEPRINT } from '@/lib/constants';
import { calculateExamScore } from '@/lib/scoring';

export function ExamPatternPage() {
  const sampleCalculation = calculateExamScore({
    correctCount: 150,
    incorrectCount: 30,
    unansweredCount: 20,
  });

  return (
    <Container className="py-12 sm:py-16">
      <SeoHead
        title="MEC CEE Exam Pattern & Negative Marking Scheme"
        description="Understand the 200-MCQ, 180-minute MEC CEE exam blueprint, subject weightage, and +1 / -0.25 negative marking scoring formula."
        canonicalPath="/exam-pattern"
      />

      <div className="mx-auto max-w-4xl space-y-8">
        <div className="space-y-3">
          <p className="text-sm font-semibold text-teal-700 uppercase">Blueprint &amp; Rules</p>
          <h1 className="text-3xl font-extrabold tracking-tight text-navy-800 sm:text-4xl">
            CEE Examination Structure &amp; Marking Scheme
          </h1>
          <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
            Our mock examinations mirror the common bachelor-level medical entrance structure for
            MBBS, BDS, and BSc Nursing candidates.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Subject-Wise Question &amp; Mark Distribution</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold tracking-wider text-slate-600 uppercase">
                <tr>
                  <th className="px-6 py-3.5">Subject</th>
                  <th className="px-6 py-3.5 text-right">Questions</th>
                  <th className="px-6 py-3.5 text-right">Marks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {EXAM_BLUEPRINT.subjects.map((subject) => (
                  <tr key={subject.slug}>
                    <td className="px-6 py-3.5 font-medium text-slate-800">{subject.name}</td>
                    <td className="px-6 py-3.5 text-right text-slate-700">{subject.questions}</td>
                    <td className="px-6 py-3.5 text-right font-semibold text-navy-800">
                      {subject.marks}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t-2 border-slate-200 bg-navy-50/50 font-bold text-navy-800">
                <tr>
                  <td className="px-6 py-3.5">Total</td>
                  <td className="px-6 py-3.5 text-right">{EXAM_BLUEPRINT.totalQuestions}</td>
                  <td className="px-6 py-3.5 text-right">{EXAM_BLUEPRINT.totalMarks}</td>
                </tr>
              </tfoot>
            </table>
          </CardContent>
        </Card>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Examination Rules</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-slate-700">
              <p>
                <strong>Total Questions:</strong> {EXAM_BLUEPRINT.totalQuestions} Single Best
                Response MCQs (4 options each).
              </p>
              <p>
                <strong>Total Duration:</strong> {EXAM_BLUEPRINT.durationMinutes} minutes (3 hours)
                enforced from server start time.
              </p>
              <p>
                <strong>Correct Answer:</strong> +{EXAM_BLUEPRINT.correctMark} mark.
              </p>
              <p>
                <strong>Incorrect Answer:</strong> -{EXAM_BLUEPRINT.incorrectPenalty} mark.
              </p>
              <p>
                <strong>Unanswered Question:</strong> {EXAM_BLUEPRINT.unansweredMark} marks.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calculator className="h-5 w-5 text-medical-600" aria-hidden="true" />
                <span>Scoring Formula Example</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-slate-700">
              <p className="rounded-lg bg-slate-100 p-3 font-mono text-xs text-navy-800">
                Score = Correct Answers - (Incorrect Answers &times; 0.25)
              </p>
              <ul className="space-y-1 text-slate-600">
                <li>Correct: 150</li>
                <li>Incorrect: 30</li>
                <li>Unanswered: 20</li>
              </ul>
              <p className="font-semibold text-navy-800">
                Final Score = 150 - (30 &times; 0.25) = {sampleCalculation.score}/
                {sampleCalculation.maxScore}
              </p>
            </CardContent>
          </Card>
        </div>

        <Card className="border-blue-200 bg-blue-50/70">
          <CardContent className="flex items-start gap-3 p-5 text-sm text-navy-900">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-medical-600" aria-hidden="true" />
            <p>
              <strong>Important Note on Scores:</strong> CEE Prep Nepal calculates and displays your
              practice score and accuracy percentage on our platform only. We do not compute or
              predict official MEC percentiles, merit ranks, or admission eligibility.
            </p>
          </CardContent>
        </Card>

        <div>
          <Link
            to="/register"
            className="inline-flex min-h-10 items-center justify-center rounded-lg bg-navy-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-900"
          >
            Attempt Your Free Full-Length Mock Test
          </Link>
        </div>
      </div>
    </Container>
  );
}
