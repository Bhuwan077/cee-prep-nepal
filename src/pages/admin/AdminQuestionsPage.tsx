import { useState, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Plus,
  Search,
  Upload,
  Download,
  Eye,
  Pencil,
  Trash2,
  CheckSquare,
  FileSpreadsheet,
  AlertCircle,
  CheckCircle2,
  X,
} from 'lucide-react';
import { SeoHead } from '@/components/seo/SeoHead';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { MathText } from '@/components/ui/MathText';
import { fetchSubjects, fetchTopics } from '@/services/catalog.service';
import {
  adminBulkImportQuestions,
  adminBulkUpdateQuestionStatus,
  adminDeleteDraftQuestion,
  fetchAdminQuestions,
  fetchExistingQuestionHashes,
  fetchMatchingQuestionIds,
} from '@/services/adminQuestions.service';
import {
  exportQuestionsToCsv,
  generateCsvTemplateString,
  normalizeQuestionText,
  validateQuestionCsv,
  type CsvValidationResult,
} from '@/lib/csvImporter';
import type {
  CognitiveLevel,
  DifficultyLevel,
  Question,
  QuestionStatus,
} from '@/types/domain.types';

const STATUS_TONE: Record<QuestionStatus, 'neutral' | 'warning' | 'primary' | 'success' | 'danger'> = {
  draft: 'neutral',
  pending_review: 'warning',
  approved: 'primary',
  published: 'success',
  archived: 'danger',
};

function triggerDownload(filename: string, content: string, mime = 'text/csv;charset=utf-8;') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function AdminQuestionsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [topicId, setTopicId] = useState('');
  const [difficulty, setDifficulty] = useState<DifficultyLevel | ''>('');
  const [cognitiveLevel, setCognitiveLevel] = useState<CognitiveLevel | ''>('');
  const [statusFilter, setStatusFilter] = useState<QuestionStatus | ''>('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [previewQuestion, setPreviewQuestion] = useState<Question | null>(null);
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [csvValidation, setCsvValidation] = useState<CsvValidationResult | null>(null);
  const [csvImportSummary, setCsvImportSummary] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const resetView = () => {
    setPage(1);
    setSelectedIds([]);
  };

  const { data: subjects = [] } = useQuery({
    queryKey: ['subjects'],
    queryFn: fetchSubjects,
  });

  const { data: topics = [] } = useQuery({
    queryKey: ['topics'],
    queryFn: () => fetchTopics(),
  });

  const filteredTopics = subjectId ? topics.filter((t) => t.subject_id === subjectId) : topics;

  const { data: questionPage, isLoading } = useQuery({
    queryKey: [
      'admin-questions',
      page,
      search,
      subjectId,
      topicId,
      difficulty,
      cognitiveLevel,
      statusFilter,
    ],
    queryFn: () =>
      fetchAdminQuestions({
        page,
        pageSize: 20,
        search,
        subjectId,
        topicId,
        difficulty,
        cognitiveLevel,
        status: statusFilter,
      }),
  });

  const bulkStatusMutation = useMutation({
    mutationFn: ({ ids, status }: { ids: string[]; status: QuestionStatus }) =>
      adminBulkUpdateQuestionStatus(ids, status),
    onSuccess: (res, vars) => {
      setSelectedIds([]);
      setActionMessage({
        type: 'success',
        text: `Updated ${res.updated_count} question(s) to "${vars.status}".`,
      });
      void queryClient.invalidateQueries({ queryKey: ['admin-questions'] });
    },
    onError: (err) => {
      setActionMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Bulk update failed.',
      });
    },
  });

  const deleteDraftMutation = useMutation({
    mutationFn: (id: string) => adminDeleteDraftQuestion(id),
    onSuccess: () => {
      setActionMessage({ type: 'success', text: 'Draft question deleted.' });
      void queryClient.invalidateQueries({ queryKey: ['admin-questions'] });
    },
    onError: (err) => {
      setActionMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to delete draft question.',
      });
    },
  });

  const bulkImportMutation = useMutation({
    mutationFn: adminBulkImportQuestions,
    onSuccess: (res) => {
      setCsvImportSummary(`Successfully imported ${res.imported_count} validated questions.`);
      setCsvValidation(null);
      void queryClient.invalidateQueries({ queryKey: ['admin-questions'] });
    },
    onError: (err) => {
      setActionMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'CSV import failed.',
      });
    },
  });

  const handleCsvFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvImportSummary(null);
    try {
      const [content, existingTexts] = await Promise.all([
        file.text(),
        fetchExistingQuestionHashes(),
      ]);
      const existingNormalized = new Set(existingTexts.map(normalizeQuestionText));
      const validation = validateQuestionCsv(content, subjects, topics, existingNormalized);
      setCsvValidation(validation);
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to read CSV file.',
      });
    }
  };

  const selectAllMutation = useMutation({
    mutationFn: fetchMatchingQuestionIds,
    onSuccess: (ids) => setSelectedIds(ids),
    onError: (err) => {
      setActionMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to select questions.',
      });
    },
  });

  const questions = questionPage?.items ?? [];
  const totalCount = questionPage?.totalCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / 20));

  const toggleAllVisible = () => {
    if (selectedIds.length === questions.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(questions.map((q) => q.id));
    }
  };

  const toggleRow = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="space-y-6">
      <SeoHead
        title="Question Bank Management"
        description="Manage, review, import, export, and publish MEC CEE MCQs."
        canonicalPath="/admin/questions"
        noIndex
      />

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-navy-800">Question Bank</h1>
          <p className="mt-1 text-sm text-slate-600">
            {totalCount} total question record(s). Only published questions appear in examinations.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Download className="h-4 w-4" />}
            onClick={() =>
              triggerDownload('cee-prep-questions-export.csv', exportQuestionsToCsv(questions))
            }
          >
            Export Page CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Upload className="h-4 w-4" />}
            onClick={() => setCsvModalOpen(true)}
          >
            Import CSV
          </Button>
          <Link
            to="/admin/questions/create"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-navy-800 px-3.5 py-1.5 text-sm font-semibold text-white hover:bg-navy-900"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create Question</span>
          </Link>
        </div>
      </div>

      {actionMessage && (
        <div
          role="alert"
          className={
            actionMessage.type === 'success'
              ? 'flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900'
              : 'flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800'
          }
        >
          <span>{actionMessage.text}</span>
          <button type="button" onClick={() => setActionMessage(null)} aria-label="Dismiss alert">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Filters */}
      <Card>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search
              className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                resetView();
              }}
              placeholder="Search question text..."
              aria-label="Search question text"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm"
            />
          </div>

          <select
            value={subjectId}
            aria-label="Filter by subject"
            onChange={(e) => {
              setSubjectId(e.target.value);
              setTopicId('');
              resetView();
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            value={topicId}
            aria-label="Filter by topic"
            onChange={(e) => {
              setTopicId(e.target.value);
              resetView();
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Topics</option>
            {filteredTopics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>

          <select
            value={difficulty}
            aria-label="Filter by difficulty"
            onChange={(e) => {
              setDifficulty(e.target.value as DifficultyLevel | '');
              resetView();
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Difficulties</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>

          <select
            value={statusFilter}
            aria-label="Filter by review status"
            onChange={(e) => {
              setStatusFilter(e.target.value as QuestionStatus | '');
              resetView();
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Statuses</option>
            <option value="draft">Draft</option>
            <option value="pending_review">Pending Review</option>
            <option value="approved">Approved</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>

          <select
            value={cognitiveLevel}
            aria-label="Filter by cognitive level"
            onChange={(e) => {
              setCognitiveLevel(e.target.value as CognitiveLevel | '');
              resetView();
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm sm:col-span-2 lg:col-span-2"
          >
            <option value="">All Cognitive Levels</option>
            <option value="recall">Recall</option>
            <option value="understanding">Understanding</option>
            <option value="application">Application</option>
          </select>
        </CardContent>
      </Card>

      {/* Bulk actions bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm">
          <span className="font-semibold text-navy-800">
            {selectedIds.length} question(s) selected
          </span>
          <div className="flex flex-wrap gap-2">
            {selectedIds.length < totalCount && (
              <Button
                size="sm"
                variant="outline"
                isLoading={selectAllMutation.isPending}
                onClick={() =>
                  selectAllMutation.mutate({
                    search,
                    subjectId,
                    topicId,
                    difficulty,
                    cognitiveLevel,
                    status: statusFilter,
                  })
                }
              >
                Select all {totalCount} matching
              </Button>
            )}
            <Button
              size="sm"
              variant="secondary"
              leftIcon={<CheckSquare className="h-4 w-4" />}
              isLoading={bulkStatusMutation.isPending}
              onClick={() =>
                bulkStatusMutation.mutate({ ids: selectedIds, status: 'approved' })
              }
            >
              Bulk Approve
            </Button>
            <Button
              size="sm"
              variant="accent"
              isLoading={bulkStatusMutation.isPending}
              onClick={() => {
                if (window.confirm(`Publish ${selectedIds.length} question(s)?`)) {
                  bulkStatusMutation.mutate({ ids: selectedIds, status: 'published' });
                }
              }}
            >
              Bulk Publish
            </Button>
            <Button
              size="sm"
              variant="outline"
              isLoading={bulkStatusMutation.isPending}
              onClick={() =>
                bulkStatusMutation.mutate({ ids: selectedIds, status: 'archived' })
              }
            >
              Archive
            </Button>
          </div>
        </div>
      )}

      {/* Table */}
      <Card>
        <CardContent className="overflow-x-auto p-0">
          {isLoading ? (
            <div className="p-8 text-center text-sm text-slate-500">Loading question bank...</div>
          ) : questions.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No questions matched your current filters.
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-3">
                    <input
                      type="checkbox"
                      aria-label="Select all visible questions"
                      checked={selectedIds.length === questions.length && questions.length > 0}
                      onChange={toggleAllVisible}
                    />
                  </th>
                  <th className="px-4 py-3">Question</th>
                  <th className="px-4 py-3">Subject / Topic</th>
                  <th className="px-4 py-3">Level</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {questions.map((q) => (
                  <tr key={q.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 align-top">
                      <input
                        type="checkbox"
                        aria-label={`Select question ${q.id}`}
                        checked={selectedIds.includes(q.id)}
                        onChange={() => toggleRow(q.id)}
                      />
                    </td>
                    <td className="max-w-md px-4 py-3 align-top">
                      <p className="line-clamp-2 font-medium text-slate-800">
                        <MathText text={q.question_text} />
                      </p>
                    </td>
                    <td className="px-4 py-3 align-top text-xs text-slate-600">
                      <p className="font-semibold text-navy-800">{q.subject?.name}</p>
                      <p>{q.topic?.name}</p>
                    </td>
                    <td className="px-4 py-3 align-top text-xs capitalize text-slate-600">
                      <p>{q.difficulty}</p>
                      <p>{q.cognitive_level}</p>
                    </td>
                    <td className="px-4 py-3 align-top">
                      <Badge tone={STATUS_TONE[q.status]}>{q.status.replace('_', ' ')}</Badge>
                    </td>
                    <td className="px-4 py-3 text-right align-top">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setPreviewQuestion(q)}
                          aria-label="Preview question"
                          className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 hover:text-navy-800 cursor-pointer"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <Link
                          to={`/admin/questions/${q.id}/edit`}
                          aria-label="Edit question"
                          className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 hover:text-navy-800"
                        >
                          <Pencil className="h-4 w-4" />
                        </Link>
                        {q.status === 'draft' && (
                          <button
                            type="button"
                            onClick={() => deleteDraftMutation.mutate(q.id)}
                            aria-label="Delete draft question"
                            className="rounded-lg p-1.5 text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      {/* Pagination */}
      <div className="flex items-center justify-between text-sm text-slate-600">
        <span>
          Page {page} of {totalPages}
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      </div>

      {/* Preview Modal */}
      {previewQuestion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <Card className="max-h-[90vh] w-full max-w-2xl overflow-y-auto">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Question Preview</CardTitle>
              <button
                type="button"
                onClick={() => setPreviewQuestion(null)}
                aria-label="Close preview"
              >
                <X className="h-5 w-5 text-slate-500" />
              </button>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="flex flex-wrap gap-2">
                <Badge tone="primary">{previewQuestion.subject?.name}</Badge>
                <Badge tone="neutral">{previewQuestion.topic?.name}</Badge>
                <Badge tone={STATUS_TONE[previewQuestion.status]}>{previewQuestion.status}</Badge>
              </div>
              <p className="text-base font-medium text-navy-800">
                <MathText text={previewQuestion.question_text} />
              </p>
              {previewQuestion.image_path && (
                <img
                  src={previewQuestion.image_path}
                  alt="Question diagram"
                  className="max-h-60 rounded-xl border border-slate-200 object-contain"
                />
              )}
              <ul className="space-y-2">
                {[...(previewQuestion.options ?? [])]
                  .sort((a, b) => a.display_order - b.display_order)
                  .map((opt) => (
                    <li
                      key={opt.id}
                      className={
                        opt.is_correct
                          ? 'rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 font-medium text-emerald-950'
                          : 'rounded-xl border border-slate-200 px-3.5 py-2.5 text-slate-700'
                      }
                    >
                      <strong className="mr-2">{opt.option_label}.</strong>
                      <MathText text={opt.option_text} />
                    </li>
                  ))}
              </ul>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-semibold text-navy-800 uppercase">Explanation</p>
                <p className="mt-1 text-slate-700">
                  <MathText text={previewQuestion.explanation || 'No explanation provided yet.'} />
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* CSV Importer Modal */}
      {csvModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <Card className="max-h-[90vh] w-full max-w-3xl overflow-y-auto">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <FileSpreadsheet className="h-5 w-5 text-medical-600" />
                <span>CSV Question Bulk Importer</span>
              </CardTitle>
              <button
                type="button"
                onClick={() => setCsvModalOpen(false)}
                aria-label="Close CSV importer"
              >
                <X className="h-5 w-5 text-slate-500" />
              </button>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs text-slate-600">
                  Validation is all-or-nothing: invalid rows or duplicates block import before any
                  record is inserted.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<Download className="h-4 w-4" />}
                  onClick={() =>
                    triggerDownload('cee-prep-question-template.csv', generateCsvTemplateString())
                  }
                >
                  Download Template CSV
                </Button>
              </div>

              <div>
                <label htmlFor="csvFile" className="block font-medium text-slate-700">
                  Select CSV File
                </label>
                <input
                  id="csvFile"
                  type="file"
                  accept=".csv,text/csv"
                  onChange={(e) => void handleCsvFileChange(e)}
                  className="mt-1.5 block w-full text-sm text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-navy-800 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-white"
                />
              </div>

              {csvImportSummary && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-emerald-900">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                  <span>{csvImportSummary}</span>
                </div>
              )}

              {csvValidation && (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-3 text-xs">
                    <Badge tone="neutral">Total Rows: {csvValidation.totalRows}</Badge>
                    <Badge tone="success">Valid Rows: {csvValidation.validRows.length}</Badge>
                    <Badge tone={csvValidation.errors.length > 0 ? 'danger' : 'success'}>
                      Errors: {csvValidation.errors.length}
                    </Badge>
                  </div>

                  {csvValidation.errors.length > 0 ? (
                    <div className="max-h-60 overflow-y-auto rounded-xl border border-red-200 bg-red-50 p-4">
                      <p className="mb-2 flex items-center gap-1.5 font-semibold text-red-800">
                        <AlertCircle className="h-4 w-4" />
                        <span>Fix these validation errors before importing:</span>
                      </p>
                      <ul className="space-y-1 text-xs text-red-700">
                        {csvValidation.errors.map((err, i) => (
                          <li key={`${err.rowNumber}-${err.field}-${i}`}>
                            Row {err.rowNumber} ({err.field}): {err.message}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    csvValidation.validRows.length > 0 && (
                      <Button
                        isLoading={bulkImportMutation.isPending}
                        onClick={() => bulkImportMutation.mutate(csvValidation.validRows)}
                      >
                        Import {csvValidation.validRows.length} Validated Question(s)
                      </Button>
                    )
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
