import { useEffect, useState, type ChangeEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, AlertCircle, ImagePlus } from 'lucide-react';
import { SeoHead } from '@/components/seo/SeoHead';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { fetchSubjects, fetchTopics } from '@/services/catalog.service';
import {
  adminUpsertQuestion,
  fetchAdminQuestionById,
  uploadQuestionImage,
} from '@/services/adminQuestions.service';

const questionFormSchema = z.object({
  subjectId: z.string().uuid('Select a subject.'),
  topicId: z.string().uuid('Select a topic.'),
  subtopic: z.string().optional(),
  questionText: z.string().trim().min(5, 'Question text must be at least 5 characters.'),
  imagePath: z.string().optional(),
  optionA: z.string().trim().min(1, 'Option A is required.'),
  optionB: z.string().trim().min(1, 'Option B is required.'),
  optionC: z.string().trim().min(1, 'Option C is required.'),
  optionD: z.string().trim().min(1, 'Option D is required.'),
  correctOption: z.enum(['A', 'B', 'C', 'D']),
  explanation: z.string().trim(),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  cognitiveLevel: z.enum(['recall', 'understanding', 'application']),
  sourceReference: z.string().optional(),
  status: z.enum(['draft', 'pending_review', 'approved', 'published', 'archived']),
});

type QuestionFormValues = z.infer<typeof questionFormSchema>;

export function AdminQuestionFormPage() {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  const { data: subjects = [] } = useQuery({
    queryKey: ['subjects'],
    queryFn: fetchSubjects,
  });

  const { data: topics = [] } = useQuery({
    queryKey: ['topics'],
    queryFn: () => fetchTopics(),
  });

  const { data: existingQuestion } = useQuery({
    queryKey: ['admin-question', id],
    queryFn: () => fetchAdminQuestionById(id!),
    enabled: isEditing,
  });

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<QuestionFormValues>({
    resolver: zodResolver(questionFormSchema),
    defaultValues: {
      difficulty: 'medium',
      cognitiveLevel: 'understanding',
      correctOption: 'A',
      status: 'pending_review',
      explanation: '',
    },
  });

  const selectedSubjectId = useWatch({ control, name: 'subjectId' });
  const imagePath = useWatch({ control, name: 'imagePath' });
  const availableTopics = topics.filter((t) => t.subject_id === selectedSubjectId);

  useEffect(() => {
    if (existingQuestion) {
      const sorted = [...(existingQuestion.options ?? [])].sort(
        (a, b) => a.display_order - b.display_order
      );
      const correct = sorted.find((o) => o.is_correct)?.option_label ?? 'A';
      reset({
        subjectId: existingQuestion.subject_id,
        topicId: existingQuestion.topic_id,
        subtopic: existingQuestion.subtopic ?? '',
        questionText: existingQuestion.question_text,
        imagePath: existingQuestion.image_path ?? '',
        optionA: sorted[0]?.option_text ?? '',
        optionB: sorted[1]?.option_text ?? '',
        optionC: sorted[2]?.option_text ?? '',
        optionD: sorted[3]?.option_text ?? '',
        correctOption: correct,
        explanation: existingQuestion.explanation ?? '',
        difficulty: existingQuestion.difficulty,
        cognitiveLevel: existingQuestion.cognitive_level,
        sourceReference: existingQuestion.source_reference ?? '',
        status: existingQuestion.status,
      });
    }
  }, [existingQuestion, reset]);

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSubmitError(null);
    try {
      setUploadingImage(true);
      const url = await uploadQuestionImage(file);
      setValue('imagePath', url);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingImage(false);
    }
  };

  const onSubmit = async (values: QuestionFormValues) => {
    setSubmitError(null);
    try {
      await adminUpsertQuestion({
        id,
        subject_id: values.subjectId,
        topic_id: values.topicId,
        subtopic: values.subtopic || null,
        question_text: values.questionText,
        image_path: values.imagePath || null,
        explanation: values.explanation,
        difficulty: values.difficulty,
        cognitive_level: values.cognitiveLevel,
        source_reference: values.sourceReference || null,
        status: values.status,
        options: [
          {
            option_label: 'A',
            option_text: values.optionA,
            is_correct: values.correctOption === 'A',
            display_order: 1,
          },
          {
            option_label: 'B',
            option_text: values.optionB,
            is_correct: values.correctOption === 'B',
            display_order: 2,
          },
          {
            option_label: 'C',
            option_text: values.optionC,
            is_correct: values.correctOption === 'C',
            display_order: 3,
          },
          {
            option_label: 'D',
            option_text: values.optionD,
            is_correct: values.correctOption === 'D',
            display_order: 4,
          },
        ],
      });
      await queryClient.invalidateQueries({ queryKey: ['admin-questions'] });
      navigate('/admin/questions');
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to save question.');
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <SeoHead
        title={isEditing ? 'Edit Question' : 'Create Question'}
        description="Author and review an MCQ record."
        canonicalPath="/admin/questions"
        noIndex
      />

      <div className="flex items-center justify-between">
        <Link
          to="/admin/questions"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-medical-600 hover:text-medical-700"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Question Bank</span>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{isEditing ? 'Edit Question Record' : 'Create New Question'}</CardTitle>
        </CardHeader>
        <CardContent>
          {submitError && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{submitError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="subjectId" className="block text-sm font-medium text-slate-700">
                  Subject
                </label>
                <select
                  id="subjectId"
                  {...register('subjectId')}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Select subject</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                {errors.subjectId && (
                  <p className="mt-1 text-xs text-red-600">{errors.subjectId.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="topicId" className="block text-sm font-medium text-slate-700">
                  Topic
                </label>
                <select
                  id="topicId"
                  {...register('topicId')}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">Select topic</option>
                  {availableTopics.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
                {errors.topicId && (
                  <p className="mt-1 text-xs text-red-600">{errors.topicId.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="subtopic" className="block text-sm font-medium text-slate-700">
                  Subtopic (Optional)
                </label>
                <input
                  id="subtopic"
                  type="text"
                  {...register('subtopic')}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="questionText" className="block text-sm font-medium text-slate-700">
                Question Prompt
              </label>
              <textarea
                id="questionText"
                rows={4}
                {...register('questionText')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
              />
              {errors.questionText && (
                <p className="mt-1 text-xs text-red-600">{errors.questionText.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <label htmlFor="diagramUpload" className="block text-sm font-medium text-slate-700">
                Diagram / Image (Optional, max 2 MB)
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <label
                  htmlFor="diagramUpload"
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-navy-800 hover:bg-slate-50 cursor-pointer"
                >
                  <ImagePlus className="h-4 w-4" />
                  <span>{uploadingImage ? 'Uploading...' : 'Upload Image'}</span>
                </label>
                <input
                  id="diagramUpload"
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  onChange={(e) => void handleImageUpload(e)}
                  className="sr-only"
                />
                {imagePath && (
                  <button
                    type="button"
                    onClick={() => setValue('imagePath', '')}
                    className="text-xs font-medium text-red-600 underline"
                  >
                    Remove attached image
                  </button>
                )}
              </div>
              {imagePath && (
                <img
                  src={imagePath}
                  alt="Uploaded diagram preview"
                  className="max-h-44 rounded-xl border border-slate-200 object-contain"
                />
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {(['A', 'B', 'C', 'D'] as const).map((label) => {
                const fieldName = `option${label}` as
                  | 'optionA'
                  | 'optionB'
                  | 'optionC'
                  | 'optionD';
                return (
                  <div key={label}>
                    <label
                      htmlFor={fieldName}
                      className="block text-sm font-medium text-slate-700"
                    >
                      Option {label}
                    </label>
                    <input
                      id={fieldName}
                      type="text"
                      {...register(fieldName)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    />
                    {errors[fieldName] && (
                      <p className="mt-1 text-xs text-red-600">{errors[fieldName]?.message}</p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="grid gap-4 sm:grid-cols-4">
              <div>
                <label htmlFor="correctOption" className="block text-sm font-medium text-slate-700">
                  Correct Answer
                </label>
                <select
                  id="correctOption"
                  {...register('correctOption')}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="A">Option A</option>
                  <option value="B">Option B</option>
                  <option value="C">Option C</option>
                  <option value="D">Option D</option>
                </select>
              </div>

              <div>
                <label htmlFor="difficulty" className="block text-sm font-medium text-slate-700">
                  Difficulty
                </label>
                <select
                  id="difficulty"
                  {...register('difficulty')}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="cognitiveLevel"
                  className="block text-sm font-medium text-slate-700"
                >
                  Cognitive Level
                </label>
                <select
                  id="cognitiveLevel"
                  {...register('cognitiveLevel')}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="recall">Recall</option>
                  <option value="understanding">Understanding</option>
                  <option value="application">Application</option>
                </select>
              </div>

              <div>
                <label htmlFor="status" className="block text-sm font-medium text-slate-700">
                  Review Status
                </label>
                <select
                  id="status"
                  {...register('status')}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="draft">Draft</option>
                  <option value="pending_review">Pending Review</option>
                  <option value="approved">Approved</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="explanation" className="block text-sm font-medium text-slate-700">
                Explanation (Required before Approval/Publishing)
              </label>
              <textarea
                id="explanation"
                rows={3}
                {...register('explanation')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="sourceReference" className="block text-sm font-medium text-slate-700">
                Source / Reference Note
              </label>
              <input
                id="sourceReference"
                type="text"
                {...register('sourceReference')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                placeholder="Original MEC-aligned item / NEB Grade 12 reference"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Link
                to="/admin/questions"
                className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
              >
                Cancel
              </Link>
              <Button type="submit" isLoading={isSubmitting}>
                {isEditing ? 'Update Question' : 'Save Question'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
