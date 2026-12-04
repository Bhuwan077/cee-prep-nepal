import { useCallback, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Clock,
  Bookmark,
  Check,
  Grid3X3,
  ChevronLeft,
  ChevronRight,
  Send,
  AlertCircle,
  CloudCheck,
  RefreshCw,
  X,
} from 'lucide-react';
import { SeoHead } from '@/components/seo/SeoHead';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent } from '@/components/ui/Card';
import { MathText } from '@/components/ui/MathText';
import { useExamSession } from '@/features/exam/useExamSession';
import { checkPracticeQuestionFeedback } from '@/services/exam.service';
import { formatDurationSeconds } from '@/lib/scoring';
import { cn } from '@/lib/cn';

interface ImmediateFeedbackState {
  correct_option_id: string;
  is_correct: boolean;
  explanation: string;
}

export function ExamRunnerPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const navigate = useNavigate();

  const handleFinalized = useCallback(
    (finalId: string) => {
      navigate(`/dashboard/results/${finalId}`, { replace: true });
    },
    [navigate]
  );

  const {
    loading,
    loadError,
    session,
    questions,
    currentQuestion,
    currentIndex,
    answersMap,
    saveStatus,
    remainingSeconds,
    isSubmitting,
    counts,
    selectOption,
    toggleMarkForReview,
    flushAndGoTo,
    submitExam,
  } = useExamSession(attemptId, handleFinalized);

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [feedbackByQuestion, setFeedbackByQuestion] = useState<
    Record<string, ImmediateFeedbackState>
  >({});
  const [checkingFeedback, setCheckingFeedback] = useState(false);

  const isImmediatePractice =
    session?.attempt.attempt_mode === 'practice' &&
    session.attempt.practice_config?.feedback_mode === 'immediate';

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="flex items-center gap-3 text-sm font-medium text-slate-600">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-navy-800 border-t-transparent" />
          <span>Loading examination session...</span>
        </div>
      </div>
    );
  }

  if (loadError || !session || !currentQuestion) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <Card className="max-w-md">
          <CardContent className="space-y-4 p-8 text-center">
            <AlertCircle className="mx-auto h-10 w-10 text-red-600" aria-hidden="true" />
            <h1 className="text-xl font-bold text-navy-800">Unable to Open Examination</h1>
            <p className="text-sm text-slate-600">
              {loadError || 'No questions were found for this attempt.'}
            </p>
            <Button onClick={() => navigate('/dashboard')}>Return to Dashboard</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const currentAnswer = answersMap[currentQuestion.question_id] ?? {
    selectedOptionId: null,
    isMarkedForReview: false,
  };
  const immediateFeedback = feedbackByQuestion[currentQuestion.question_id];
  const lowTimeWarning = remainingSeconds !== null && remainingSeconds <= 600;

  const handleCheckImmediateFeedback = async () => {
    if (!attemptId || !currentAnswer.selectedOptionId) return;
    setCheckingFeedback(true);
    try {
      const fb = await checkPracticeQuestionFeedback(
        attemptId,
        currentQuestion.question_id,
        currentAnswer.selectedOptionId
      );
      setFeedbackByQuestion((prev) => ({
        ...prev,
        [currentQuestion.question_id]: fb,
      }));
    } finally {
      setCheckingFeedback(false);
    }
  };

  const paletteContent = (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-2">
          <p className="font-semibold text-emerald-900">Answered</p>
          <p className="text-base font-bold text-emerald-700">{counts.answered}</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2">
          <p className="font-semibold text-slate-700">Unanswered</p>
          <p className="text-base font-bold text-slate-800">{counts.unanswered}</p>
        </div>
        <div className="col-span-2 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-2 flex items-center justify-between">
          <span className="font-semibold text-amber-900">Marked for Review</span>
          <span className="text-base font-bold text-amber-800">{counts.marked}</span>
        </div>
      </div>

      <div className="text-[11px] text-slate-500 flex flex-wrap gap-2">
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-emerald-600" /> Solid = Answered
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-2.5 w-2.5 rounded-sm border-2 border-amber-500 bg-amber-100" />{' '}
          Star/Amber = Review
        </span>
      </div>

      <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-6 lg:grid-cols-5">
        {questions.map((q, idx) => {
          const st = answersMap[q.question_id];
          const isAnswered = Boolean(st?.selectedOptionId);
          const isMarked = Boolean(st?.isMarkedForReview);
          const isCurrent = idx === currentIndex;

          return (
            <button
              key={q.question_id}
              type="button"
              onClick={() => {
                flushAndGoTo(currentQuestion.question_id, idx);
                setPaletteOpen(false);
              }}
              aria-label={`Question ${q.position}${isAnswered ? ', answered' : ', unanswered'}${isMarked ? ', marked for review' : ''}`}
              className={cn(
                'relative flex h-9 items-center justify-center rounded-lg border text-xs font-semibold transition-colors cursor-pointer',
                isCurrent && 'ring-2 ring-navy-800 ring-offset-1',
                isAnswered && !isMarked && 'border-emerald-700 bg-emerald-600 text-white',
                isMarked &&
                  !isAnswered &&
                  'border-2 border-amber-500 bg-amber-100 text-amber-900',
                isAnswered &&
                  isMarked &&
                  'border-2 border-amber-400 bg-teal-700 text-white',
                !isAnswered &&
                  !isMarked &&
                  'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
              )}
            >
              {q.position}
              {isMarked && (
                <span
                  aria-hidden="true"
                  className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full border border-white bg-amber-500"
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <SeoHead
        title={`${session.attempt.title} — Exam`}
        description="Active CEE Prep Nepal examination session."
        canonicalPath={`/exam/${attemptId ?? ''}`}
        noIndex
      />

      {/* Sticky Top Exam Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white shadow-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <h1 className="truncate text-sm font-bold text-navy-800 sm:text-base">
              {session.attempt.title}
            </h1>
            <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
              <span>
                Question {currentIndex + 1} of {questions.length}
              </span>
              <span aria-hidden="true">&middot;</span>
              <span className="inline-flex items-center gap-1">
                {saveStatus === 'saved' && (
                  <>
                    <CloudCheck className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    <span>Saved</span>
                  </>
                )}
                {saveStatus === 'saving' && (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 animate-spin text-medical-600" aria-hidden="true" />
                    <span>Saving...</span>
                  </>
                )}
                {(saveStatus === 'retrying' || saveStatus === 'error') && (
                  <span className="font-semibold text-amber-700">Offline &mdash; retrying save</span>
                )}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {remainingSeconds !== null && (
              <div
                role="timer"
                aria-live="off"
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-bold tabular-nums',
                  lowTimeWarning
                    ? 'border-red-300 bg-red-50 text-red-700'
                    : 'border-navy-200 bg-navy-50 text-navy-800'
                )}
              >
                <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{formatDurationSeconds(remainingSeconds)}</span>
              </div>
            )}

            <Button
              variant="outline"
              size="sm"
              leftIcon={<Grid3X3 className="h-4 w-4" />}
              onClick={() => setPaletteOpen(true)}
              className="lg:hidden"
            >
              Palette
            </Button>

            <Button
              variant="primary"
              size="sm"
              leftIcon={<Send className="h-4 w-4" />}
              onClick={() => setConfirmModalOpen(true)}
            >
              Submit
            </Button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="mx-auto grid w-full max-w-7xl flex-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12">
        <main className="flex flex-col justify-between gap-6 lg:col-span-8">
          <Card>
            <CardContent className="space-y-6 p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="primary">Q. {currentQuestion.position}</Badge>
                  <Badge tone="teal">{currentQuestion.subject_name}</Badge>
                  <Badge tone="neutral">{currentQuestion.topic_name}</Badge>
                </div>
                {currentAnswer.isMarkedForReview && (
                  <Badge tone="warning" icon={<Bookmark className="h-3 w-3" />}>
                    Marked for Review
                  </Badge>
                )}
              </div>

              <div className="space-y-4">
                <p className="text-base leading-relaxed font-medium text-slate-900 sm:text-lg">
                  <MathText text={currentQuestion.question_text} />
                </p>
                {currentQuestion.image_path && (
                  <img
                    src={currentQuestion.image_path}
                    alt={`Illustration for question ${currentQuestion.position}`}
                    className="max-h-72 rounded-xl border border-slate-200 object-contain"
                  />
                )}
              </div>

              <fieldset className="space-y-3">
                <legend className="sr-only">Answer choices</legend>
                {[...currentQuestion.options]
                  .sort((a, b) => a.display_order - b.display_order)
                  .map((option) => {
                    const isSelected = currentAnswer.selectedOptionId === option.id;
                    const isCorrectInImmediate =
                      immediateFeedback?.correct_option_id === option.id;
                    const isWrongInImmediate =
                      Boolean(immediateFeedback) &&
                      isSelected &&
                      !immediateFeedback?.is_correct;

                    return (
                      <label
                        key={option.id}
                        className={cn(
                          'flex min-h-14 cursor-pointer items-start gap-3 rounded-xl border p-4 text-sm transition-colors sm:text-base',
                          !immediateFeedback &&
                            isSelected &&
                            'border-medical-600 bg-blue-50/70 ring-1 ring-medical-600',
                          !immediateFeedback &&
                            !isSelected &&
                            'border-slate-200 bg-white hover:bg-slate-50',
                          isCorrectInImmediate && 'border-emerald-500 bg-emerald-50',
                          isWrongInImmediate && 'border-red-400 bg-red-50'
                        )}
                      >
                        <input
                          type="radio"
                          name={`question-${currentQuestion.question_id}`}
                          value={option.id}
                          checked={isSelected}
                          onChange={() => selectOption(currentQuestion.question_id, option.id)}
                          className="mt-1 h-4 w-4 shrink-0 text-medical-600"
                        />
                        <span className="font-bold text-navy-800">{option.option_label}.</span>
                        <span className="flex-1 text-slate-800">
                          <MathText text={option.option_text} />
                        </span>
                        {isSelected && (
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-medical-600" aria-hidden="true" />
                        )}
                      </label>
                    );
                  })}
              </fieldset>

              {isImmediatePractice && currentAnswer.selectedOptionId && !immediateFeedback && (
                <div>
                  <Button
                    variant="accent"
                    size="sm"
                    isLoading={checkingFeedback}
                    onClick={() => void handleCheckImmediateFeedback()}
                  >
                    Check Answer &amp; Explanation
                  </Button>
                </div>
              )}

              {immediateFeedback && (
                <div
                  className={cn(
                    'rounded-xl border p-4 text-sm',
                    immediateFeedback.is_correct
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                      : 'border-red-200 bg-red-50 text-red-950'
                  )}
                >
                  <p className="font-bold">
                    {immediateFeedback.is_correct ? 'Correct Answer!' : 'Incorrect Answer'}
                  </p>
                  <p className="mt-1 leading-relaxed">
                    <MathText text={immediateFeedback.explanation} />
                  </p>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => toggleMarkForReview(currentQuestion.question_id)}
                    leftIcon={<Bookmark className="h-4 w-4" />}
                  >
                    {currentAnswer.isMarkedForReview ? 'Unmark Review' : 'Mark for Review'}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={!currentAnswer.selectedOptionId}
                    onClick={() => selectOption(currentQuestion.question_id, null)}
                  >
                    Clear Selection
                  </Button>
                </div>

                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentIndex === 0}
                    onClick={() =>
                      flushAndGoTo(currentQuestion.question_id, Math.max(0, currentIndex - 1))
                    }
                    leftIcon={<ChevronLeft className="h-4 w-4" />}
                  >
                    Previous
                  </Button>
                  {currentIndex < questions.length - 1 ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        flushAndGoTo(currentQuestion.question_id, currentIndex + 1)
                      }
                      rightIcon={<ChevronRight className="h-4 w-4" />}
                    >
                      Save &amp; Next
                    </Button>
                  ) : (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => setConfirmModalOpen(true)}
                    >
                      Review &amp; Submit
                    </Button>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </main>

        {/* Desktop Sidebar Palette */}
        <aside className="hidden lg:col-span-4 lg:block">
          <Card className="sticky top-24">
            <CardContent className="max-h-[calc(100vh-8rem)] overflow-y-auto p-5">
              <h2 className="mb-4 text-sm font-bold text-navy-800 uppercase">
                Question Palette
              </h2>
              {paletteContent}
            </CardContent>
          </Card>
        </aside>
      </div>

      {/* Mobile Palette Drawer */}
      {paletteOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 lg:hidden">
          <div className="h-full w-80 max-w-[90vw] overflow-y-auto bg-white p-5 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-bold text-navy-800 uppercase">Question Palette</h2>
              <button
                type="button"
                onClick={() => setPaletteOpen(false)}
                aria-label="Close palette"
              >
                <X className="h-5 w-5 text-slate-600" />
              </button>
            </div>
            {paletteContent}
          </div>
        </div>
      )}

      {/* Submission Confirmation Modal */}
      {confirmModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <Card className="w-full max-w-md">
            <CardContent className="space-y-5 p-6">
              <div>
                <h2 className="text-xl font-bold text-navy-800">Confirm Final Submission</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Once submitted, answers cannot be edited and your score will be finalized
                  immediately.
                </p>
              </div>

              <dl className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                  <dt className="text-xs text-emerald-800">Answered</dt>
                  <dd className="mt-1 text-xl font-bold text-emerald-700">{counts.answered}</dd>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <dt className="text-xs text-slate-600">Unanswered</dt>
                  <dd className="mt-1 text-xl font-bold text-slate-800">{counts.unanswered}</dd>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                  <dt className="text-xs text-amber-800">Marked</dt>
                  <dd className="mt-1 text-xl font-bold text-amber-800">{counts.marked}</dd>
                </div>
              </dl>

              <div className="flex justify-end gap-3">
                <Button
                  variant="outline"
                  disabled={isSubmitting}
                  onClick={() => setConfirmModalOpen(false)}
                >
                  Continue Exam
                </Button>
                <Button
                  variant="primary"
                  isLoading={isSubmitting}
                  onClick={() => void submitExam()}
                >
                  Confirm &amp; Submit
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
