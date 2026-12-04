import { useMemo, useState } from 'react';
import { Link, NavLink, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { AlertCircle, BookOpen, Crown, Play, Target } from 'lucide-react';
import { SeoHead } from '@/components/seo/SeoHead';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/features/auth/AuthContext';
import { fetchPracticeAvailability, createPracticeSession } from '@/services/practice.service';
import { fetchStudentAnalytics } from '@/services/analytics.service';
import { cn } from '@/lib/cn';
import type { DifficultyLevel } from '@/types/domain.types';

const SUBJECT_ROUTES = [
  { slug: '', label: 'Custom All Subjects' },
  { slug: 'physics', label: 'Physics' },
  { slug: 'chemistry', label: 'Chemistry' },
  { slug: 'botany', label: 'Botany' },
  { slug: 'zoology', label: 'Zoology' },
  { slug: 'mental-agility', label: 'Mental Agility' },
] as const;

export function PracticeCentrePage() {
  const { subjectSlug } = useParams<{ subjectSlug?: string }>();
  const { isPremium, isAdmin } = useAuth();
  const navigate = useNavigate();

  const [subjectOverride, setSubjectOverride] = useState<{
    slug: string | undefined;
    ids: string[];
  } | null>(null);
  const [topicOverride, setTopicOverride] = useState<{
    slug: string | undefined;
    ids: string[];
  } | null>(null);
  const [difficulty, setDifficulty] = useState<DifficultyLevel | ''>('');
  const [questionCount, setQuestionCount] = useState(20);
  const [timedMode, setTimedMode] = useState(false);
  const [durationMinutes, setDurationMinutes] = useState(20);
  const [feedbackMode, setFeedbackMode] = useState<'end' | 'immediate'>('immediate');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data: availability = [], isLoading } = useQuery({
    queryKey: ['practice-availability'],
    queryFn: fetchPracticeAvailability,
  });

  const { data: analytics } = useQuery({
    queryKey: ['student-analytics'],
    queryFn: fetchStudentAnalytics,
    enabled: isPremium || isAdmin,
  });

  const subjects = useMemo(() => {
    const map = new Map<string, { id: string; slug: string; name: string }>();
    for (const row of availability) {
      if (!map.has(row.subject_id)) {
        map.set(row.subject_id, {
          id: row.subject_id,
          slug: row.subject_slug,
          name: row.subject_name,
        });
      }
    }
    return Array.from(map.values());
  }, [availability]);

  const routeSubjectId = useMemo(
    () => (subjectSlug ? subjects.find((s) => s.slug === subjectSlug)?.id : undefined),
    [subjectSlug, subjects]
  );

  const selectedSubjectIds = useMemo(() => {
    if (subjectOverride && subjectOverride.slug === subjectSlug) {
      return subjectOverride.ids;
    }
    return routeSubjectId ? [routeSubjectId] : [];
  }, [subjectOverride, subjectSlug, routeSubjectId]);

  const selectedTopicIds = useMemo(() => {
    if (topicOverride && topicOverride.slug === subjectSlug) {
      return topicOverride.ids;
    }
    return [];
  }, [topicOverride, subjectSlug]);

  const filteredAvailability = useMemo(() => {
    return availability.filter((item) => {
      if (selectedSubjectIds.length > 0 && !selectedSubjectIds.includes(item.subject_id)) {
        return false;
      }
      return true;
    });
  }, [availability, selectedSubjectIds]);

  const matchingPublishedCount = useMemo(() => {
    const rows =
      selectedTopicIds.length > 0
        ? filteredAvailability.filter((r) => selectedTopicIds.includes(r.topic_id))
        : filteredAvailability;

    return rows.reduce((sum, r) => {
      if (difficulty === 'easy') return sum + r.easy_count;
      if (difficulty === 'medium') return sum + r.medium_count;
      if (difficulty === 'hard') return sum + r.hard_count;
      return sum + r.total_published;
    }, 0);
  }, [filteredAvailability, selectedTopicIds, difficulty]);

  const maxAllowedCount = Math.min(100, matchingPublishedCount);
  const effectiveQuestionCount = Math.max(1, Math.min(questionCount, Math.max(1, maxAllowedCount)));

  const startPracticeMutation = useMutation({
    mutationFn: (weakOnly: boolean) =>
      createPracticeSession({
        subjectIds: weakOnly ? [] : selectedSubjectIds,
        topicIds: weakOnly ? [] : selectedTopicIds,
        difficulty,
        questionCount: weakOnly ? Math.min(20, maxAllowedCount || 20) : effectiveQuestionCount,
        durationMinutes: timedMode ? durationMinutes : null,
        feedbackMode,
        weakTopicsOnly: weakOnly,
      }),
    onSuccess: (res) => {
      navigate(`/exam/${res.attempt_id}`);
    },
    onError: (err) => {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to start practice session.');
    },
  });

  const canAccessPractice = isPremium || isAdmin;

  const toggleSubject = (id: string) => {
    const next = selectedSubjectIds.includes(id)
      ? selectedSubjectIds.filter((x) => x !== id)
      : [...selectedSubjectIds, id];
    setSubjectOverride({ slug: subjectSlug, ids: next });
    setTopicOverride({ slug: subjectSlug, ids: [] });
  };

  const toggleTopic = (id: string) => {
    const next = selectedTopicIds.includes(id)
      ? selectedTopicIds.filter((x) => x !== id)
      : [...selectedTopicIds, id];
    setTopicOverride({ slug: subjectSlug, ids: next });
  };

  return (
    <div className="space-y-6">
      <SeoHead
        title="Premium Practice Centre"
        description="Subject-wise, topic-wise, custom, and weak-topic MCQ practice for MEC CEE."
        canonicalPath={subjectSlug ? `/dashboard/practice/${subjectSlug}` : '/dashboard/practice'}
        noIndex
      />

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-navy-800">Practice Centre</h1>
          <p className="mt-1 text-sm text-slate-600">
            Configure randomized subject, topic, difficulty, timing, and feedback modes.
          </p>
        </div>
        <Badge tone={canAccessPractice ? 'teal' : 'primary'}>
          {canAccessPractice ? 'Premium Unlocked' : 'Premium Feature'}
        </Badge>
      </div>

      {/* Subject Quick Tabs */}
      <nav aria-label="Practice subjects" className="flex flex-wrap gap-2">
        {SUBJECT_ROUTES.map((item) => {
          const target = item.slug ? `/dashboard/practice/${item.slug}` : '/dashboard/practice';
          return (
            <NavLink
              key={target}
              to={target}
              end={item.slug === ''}
              className={({ isActive }) =>
                cn(
                  'rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors',
                  isActive
                    ? 'border-navy-800 bg-navy-800 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                )
              }
            >
              {item.label}
            </NavLink>
          );
        })}
      </nav>

      {!canAccessPractice ? (
        <Card className="border-navy-200 bg-white">
          <CardContent className="space-y-4 p-8 text-center">
            <Crown className="mx-auto h-10 w-10 text-medical-600" aria-hidden="true" />
            <h2 className="text-xl font-bold text-navy-800">
              Upgrade to Premium for Unlimited Practice
            </h2>
            <p className="mx-auto max-w-lg text-sm text-slate-600">
              Subject-wise, topic-wise, custom randomized tests, and weak-topic drills require an
              active Premium subscription (starting at NPR 200 for 30 days).
            </p>
            <Link
              to="/dashboard/subscription"
              className="inline-flex min-h-10 items-center justify-center rounded-lg bg-navy-800 px-5 py-2 text-sm font-semibold text-white"
            >
              Explore NPR Plans
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-8">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-medical-600" />
                <span>Custom Practice Session Builder</span>
              </CardTitle>
              <CardDescription>
                Available published questions matching your filters:{' '}
                <strong className="text-navy-800">{matchingPublishedCount}</strong>
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              {errorMsg && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {isLoading ? (
                <p className="text-sm text-slate-500">Loading syllabus availability...</p>
              ) : (
                <>
                  <div>
                    <p className="mb-2 text-xs font-semibold text-slate-600 uppercase">Subjects</p>
                    <div className="flex flex-wrap gap-2">
                      {subjects.map((sub) => {
                        const selected = selectedSubjectIds.includes(sub.id);
                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => toggleSubject(sub.id)}
                            className={cn(
                              'rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer',
                              selected
                                ? 'border-medical-600 bg-blue-50 text-medical-700'
                                : 'border-slate-300 bg-white text-slate-700'
                            )}
                          >
                            {sub.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <p className="mb-2 text-xs font-semibold text-slate-600 uppercase">
                      Topics (Optional &mdash; leave empty for all topics)
                    </p>
                    <div className="max-h-52 overflow-y-auto rounded-xl border border-slate-200 p-3 space-y-1.5">
                      {filteredAvailability.map((row) => {
                        const checked = selectedTopicIds.includes(row.topic_id);
                        return (
                          <label
                            key={row.topic_id}
                            className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs hover:bg-slate-50 cursor-pointer"
                          >
                            <span className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleTopic(row.topic_id)}
                              />
                              <span className="font-medium text-slate-800">{row.topic_name}</span>
                              <span className="text-slate-400">({row.subject_name})</span>
                            </span>
                            <Badge tone="neutral">{row.total_published} Qs</Badge>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <label htmlFor="difficulty" className="block text-xs font-semibold text-slate-600 uppercase">
                        Difficulty
                      </label>
                      <select
                        id="difficulty"
                        value={difficulty}
                        onChange={(e) => setDifficulty(e.target.value as DifficultyLevel | '')}
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                      >
                        <option value="">All Levels</option>
                        <option value="easy">Easy</option>
                        <option value="medium">Medium</option>
                        <option value="hard">Hard</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="qCount" className="block text-xs font-semibold text-slate-600 uppercase">
                        Question Count (Max {maxAllowedCount})
                      </label>
                      <input
                        id="qCount"
                        type="number"
                        min={1}
                        max={Math.max(1, maxAllowedCount)}
                        value={effectiveQuestionCount}
                        onChange={(e) => setQuestionCount(Number(e.target.value))}
                        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>

                    <div>
                      <label htmlFor="feedbackMode" className="block text-xs font-semibold text-slate-600 uppercase">
                        Feedback Mode
                      </label>
                      <select
                        id="feedbackMode"
                        value={feedbackMode}
                        onChange={(e) => setFeedbackMode(e.target.value as 'immediate' | 'end')}
                        className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                      >
                        <option value="immediate">Immediate Feedback</option>
                        <option value="end">End-of-Session Review</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm">
                    <label className="flex items-center gap-2 font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={timedMode}
                        onChange={(e) => setTimedMode(e.target.checked)}
                      />
                      <span>Enable Timed Mode</span>
                    </label>
                    {timedMode && (
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={5}
                          max={180}
                          value={durationMinutes}
                          onChange={(e) => setDurationMinutes(Number(e.target.value))}
                          className="w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-sm"
                        />
                        <span className="text-xs text-slate-600">minutes</span>
                      </div>
                    )}
                  </div>

                  <Button
                    size="lg"
                    disabled={matchingPublishedCount === 0}
                    isLoading={startPracticeMutation.isPending}
                    leftIcon={<Play className="h-4 w-4" />}
                    onClick={() => startPracticeMutation.mutate(false)}
                  >
                    {matchingPublishedCount === 0
                      ? 'No Published Questions Match Filters'
                      : `Start ${effectiveQuestionCount}-Question Practice`}
                  </Button>
                </>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-4">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Target className="h-5 w-5 text-teal-600" />
                <span>Weak-Topic Practice</span>
              </CardTitle>
              <CardDescription>
                Topics below 70% accuracy in your completed attempts.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {!analytics || analytics.weak_topics.length === 0 ? (
                <p className="text-xs leading-relaxed text-slate-500">
                  Complete at least one mock or practice test to generate weak-topic focus sets from
                  your real performance.
                </p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {analytics.weak_topics.slice(0, 6).map((wt) => (
                    <li
                      key={wt.topic_id}
                      className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2"
                    >
                      <div>
                        <p className="font-semibold text-navy-800">{wt.topic_name}</p>
                        <p className="text-slate-500">{wt.subject_name}</p>
                      </div>
                      <Badge tone="warning">
                        {wt.accuracy_percent !== null ? `${wt.accuracy_percent}%` : 'N/A'}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}

              <Button
                variant="accent"
                className="w-full"
                disabled={matchingPublishedCount === 0}
                isLoading={startPracticeMutation.isPending}
                onClick={() => startPracticeMutation.mutate(true)}
              >
                Practice Weak Topics
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
