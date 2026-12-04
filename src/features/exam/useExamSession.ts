import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  getAttemptQuestions,
  saveAttemptAnswer,
  submitExamAttempt,
  type ExamQuestionItem,
  type ExamSessionPayload,
} from '@/services/exam.service';

export interface LocalAnswerState {
  selectedOptionId: string | null;
  isMarkedForReview: boolean;
}

export type SaveSyncStatus = 'saved' | 'saving' | 'retrying' | 'error';

export function computeRemainingSeconds(
  expiresAtIso: string | null,
  serverClockOffsetMs: number,
  nowMs: number = Date.now()
): number | null {
  if (!expiresAtIso) return null;
  const expiresMs = new Date(expiresAtIso).getTime();
  const estimatedServerNowMs = nowMs + serverClockOffsetMs;
  return Math.max(0, Math.floor((expiresMs - estimatedServerNowMs) / 1000));
}

export function useExamSession(
  attemptId: string | undefined,
  onFinalized: (attemptId: string) => void
) {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [session, setSession] = useState<ExamSessionPayload | null>(null);
  const [answersMap, setAnswersMap] = useState<Record<string, LocalAnswerState>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [saveStatus, setSaveStatus] = useState<SaveSyncStatus>('saved');
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const serverOffsetMsRef = useRef(0);
  const debounceTimersRef = useRef<Map<string, number>>(new Map());
  const retryQueueRef = useRef<Map<string, LocalAnswerState>>(new Map());
  const latestAnswersRef = useRef<Record<string, LocalAnswerState>>({});
  const autoSubmitTriggeredRef = useRef(false);

  const syncQuestionToServer = useCallback(
    async (questionId: string, state: LocalAnswerState) => {
      if (!attemptId) return;
      setSaveStatus('saving');
      try {
        const res = await saveAttemptAnswer(
          attemptId,
          questionId,
          state.selectedOptionId,
          state.isMarkedForReview
        );
        retryQueueRef.current.delete(questionId);
        if (res.expired) {
          onFinalized(attemptId);
          return;
        }
        setSaveStatus(retryQueueRef.current.size > 0 ? 'retrying' : 'saved');
      } catch {
        retryQueueRef.current.set(questionId, state);
        setSaveStatus('retrying');
      }
    },
    [attemptId, onFinalized]
  );

  // Initial load from authoritative RPC
  useEffect(() => {
    if (!attemptId) return;
    let active = true;

    getAttemptQuestions(attemptId)
      .then((payload) => {
        if (!active) return;

        if (payload.attempt.status === 'submitted' || payload.attempt.status === 'auto_submitted') {
          onFinalized(attemptId);
          return;
        }

        const serverNowMs = new Date(payload.attempt.server_now).getTime();
        serverOffsetMsRef.current = serverNowMs - Date.now();

        const hydrated: Record<string, LocalAnswerState> = {};
        for (const ans of payload.answers) {
          hydrated[ans.question_id] = {
            selectedOptionId: ans.selected_option_id,
            isMarkedForReview: ans.is_marked_for_review,
          };
        }

        // Recover unsynced transient retries if student refreshed while offline
        try {
          const cachedRaw = sessionStorage.getItem(`cee_retry_${attemptId}`);
          if (cachedRaw) {
            const parsed = JSON.parse(cachedRaw) as Record<string, LocalAnswerState>;
            for (const [qid, st] of Object.entries(parsed)) {
              hydrated[qid] = st;
              retryQueueRef.current.set(qid, st);
            }
          }
        } catch {
          // Ignore storage unavailability
        }

        latestAnswersRef.current = hydrated;
        setAnswersMap(hydrated);
        setSession(payload);
        setLoadError(null);
        setRemainingSeconds(
          computeRemainingSeconds(payload.attempt.expires_at, serverOffsetMsRef.current)
        );
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : 'Unable to load examination.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [attemptId, onFinalized]);

  // Flush queued transient failures periodically and on reconnect
  useEffect(() => {
    if (!attemptId) return;

    const flushRetries = async () => {
      if (retryQueueRef.current.size === 0) return;
      const entries = Array.from(retryQueueRef.current.entries());
      for (const [qid, st] of entries) {
        await syncQuestionToServer(qid, st);
      }
      try {
        if (retryQueueRef.current.size === 0) {
          sessionStorage.removeItem(`cee_retry_${attemptId}`);
        } else {
          sessionStorage.setItem(
            `cee_retry_${attemptId}`,
            JSON.stringify(Object.fromEntries(retryQueueRef.current.entries()))
          );
        }
      } catch {
        // Ignore storage unavailability
      }
    };

    const interval = window.setInterval(() => {
      void flushRetries();
    }, 4000);

    const handleOnline = () => {
      void flushRetries();
    };
    window.addEventListener('online', handleOnline);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('online', handleOnline);
    };
  }, [attemptId, syncQuestionToServer]);

  const handleSubmit = useCallback(
    async (isAuto = false) => {
      if (!attemptId || isSubmitting) return;
      setIsSubmitting(true);

      // Flush pending debounced answers before finalizing
      for (const [qid, timer] of debounceTimersRef.current.entries()) {
        window.clearTimeout(timer);
        debounceTimersRef.current.delete(qid);
        const pendingState = latestAnswersRef.current[qid];
        if (pendingState) {
          await syncQuestionToServer(qid, pendingState);
        }
      }

      try {
        await submitExamAttempt(attemptId, isAuto);
        try {
          sessionStorage.removeItem(`cee_retry_${attemptId}`);
        } catch {
          // Ignore
        }
        onFinalized(attemptId);
      } catch (err) {
        setIsSubmitting(false);
        setLoadError(err instanceof Error ? err.message : 'Unable to submit exam.');
      }
    },
    [attemptId, isSubmitting, onFinalized, syncQuestionToServer]
  );

  // Server-authoritative countdown ticker
  useEffect(() => {
    const expiresAt = session?.attempt.expires_at;
    if (!expiresAt) return;

    const interval = window.setInterval(() => {
      const next = computeRemainingSeconds(expiresAt, serverOffsetMsRef.current);
      setRemainingSeconds(next);

      if (next !== null && next <= 0 && !autoSubmitTriggeredRef.current) {
        autoSubmitTriggeredRef.current = true;
        void handleSubmit(true);
      }
    }, 1000);

    return () => window.clearInterval(interval);
  }, [session?.attempt.expires_at, handleSubmit]);

  const updateQuestionState = useCallback(
    (questionId: string, updater: (prev: LocalAnswerState) => LocalAnswerState, immediate = false) => {
      const prev = latestAnswersRef.current[questionId] ?? {
        selectedOptionId: null,
        isMarkedForReview: false,
      };
      const next = updater(prev);
      latestAnswersRef.current = { ...latestAnswersRef.current, [questionId]: next };
      setAnswersMap(latestAnswersRef.current);

      const existingTimer = debounceTimersRef.current.get(questionId);
      if (existingTimer) {
        window.clearTimeout(existingTimer);
        debounceTimersRef.current.delete(questionId);
      }

      if (immediate) {
        void syncQuestionToServer(questionId, next);
      } else {
        setSaveStatus('saving');
        const timer = window.setTimeout(() => {
          debounceTimersRef.current.delete(questionId);
          void syncQuestionToServer(questionId, next);
        }, 450);
        debounceTimersRef.current.set(questionId, timer);
      }
    },
    [syncQuestionToServer]
  );

  const questions: ExamQuestionItem[] = useMemo(() => session?.questions ?? [], [session]);
  const currentQuestion = questions[currentIndex] ?? null;

  const counts = useMemo(() => {
    let answered = 0;
    let marked = 0;
    for (const q of questions) {
      const st = answersMap[q.question_id];
      if (st?.selectedOptionId) answered += 1;
      if (st?.isMarkedForReview) marked += 1;
    }
    return {
      total: questions.length,
      answered,
      unanswered: Math.max(0, questions.length - answered),
      marked,
    };
  }, [questions, answersMap]);

  return {
    loading,
    loadError,
    session,
    questions,
    currentQuestion,
    currentIndex,
    setCurrentIndex,
    answersMap,
    saveStatus,
    remainingSeconds,
    isSubmitting,
    counts,
    selectOption: (questionId: string, optionId: string | null) =>
      updateQuestionState(questionId, (prev) => ({ ...prev, selectedOptionId: optionId })),
    toggleMarkForReview: (questionId: string) =>
      updateQuestionState(
        questionId,
        (prev) => ({ ...prev, isMarkedForReview: !prev.isMarkedForReview }),
        true
      ),
    flushAndGoTo: (questionId: string, targetIndex: number) => {
      const timer = debounceTimersRef.current.get(questionId);
      if (timer) {
        window.clearTimeout(timer);
        debounceTimersRef.current.delete(questionId);
        const pending = latestAnswersRef.current[questionId];
        if (pending) {
          void syncQuestionToServer(questionId, pending);
        }
      }
      setCurrentIndex(Math.max(0, Math.min(questions.length - 1, targetIndex)));
    },
    submitExam: () => handleSubmit(false),
  };
}
