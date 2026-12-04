import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, AlertCircle } from 'lucide-react';
import { SeoHead } from '@/components/seo/SeoHead';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { fetchSubjects } from '@/services/catalog.service';
import { adminCreateMockTest } from '@/services/exam.service';

const testSchema = z.object({
  title: z.string().trim().min(4, 'Enter an examination title.'),
  slug: z
    .string()
    .trim()
    .min(3, 'Enter a URL slug.')
    .regex(/^[a-z0-9-]+$/, 'Use lowercase letters, numbers, and hyphens only.'),
  description: z.string().optional(),
  testType: z.enum(['free_mock', 'premium_mock']),
  durationMinutes: z.number().int().min(10).max(300),
  publish: z.boolean(),
});

type TestFormValues = z.infer<typeof testSchema>;

export function AdminCreateTestPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data: subjects = [] } = useQuery({
    queryKey: ['subjects'],
    queryFn: fetchSubjects,
  });

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<TestFormValues>({
    resolver: zodResolver(testSchema),
    defaultValues: {
      testType: 'premium_mock',
      durationMinutes: 180,
      publish: true,
    },
  });

  const onSubmit = async (values: TestFormValues) => {
    setErrorMsg(null);
    try {
      await adminCreateMockTest(values);
      await queryClient.invalidateQueries({ queryKey: ['admin-tests'] });
      navigate('/admin/tests');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to create mock test.');
    }
  };

  const totalBlueprint = subjects.reduce((acc, s) => acc + s.blueprint_question_count, 0);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <SeoHead
        title="Create Mock Examination"
        description="Assemble a blueprint-verified 200-question mock test from published questions."
        canonicalPath="/admin/tests/create"
        noIndex
      />

      <Link
        to="/admin/tests"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-medical-600"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Mock Examinations</span>
      </Link>

      <Card>
        <CardHeader>
          <CardTitle>Create Blueprint Mock Test</CardTitle>
          <CardDescription>
            Automatically selects published questions matching the official {totalBlueprint}-question
            subject blueprint.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
            <p className="mb-2 font-semibold text-navy-800 uppercase">Configured Blueprint</p>
            <div className="flex flex-wrap gap-3">
              {subjects.map((s) => (
                <span key={s.id} className="rounded-md bg-white px-2.5 py-1 border border-slate-200">
                  {s.name}: <strong>{s.blueprint_question_count}</strong>
                </span>
              ))}
            </div>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div>
              <label htmlFor="title" className="block text-sm font-medium text-slate-700">
                Examination Title
              </label>
              <input
                id="title"
                type="text"
                {...register('title', {
                  onChange: (e) => {
                    const slugified = String(e.target.value)
                      .trim()
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, '-')
                      .replace(/(^-|-$)/g, '');
                    setValue('slug', slugified);
                  },
                })}
                placeholder="MECEE-BL Full Mock Test #1"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
              />
              {errors.title && (
                <p className="mt-1 text-xs text-red-600">{errors.title.message}</p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="slug" className="block text-sm font-medium text-slate-700">
                  URL Slug
                </label>
                <input
                  id="slug"
                  type="text"
                  {...register('slug')}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                />
                {errors.slug && (
                  <p className="mt-1 text-xs text-red-600">{errors.slug.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="testType" className="block text-sm font-medium text-slate-700">
                  Test Access Type
                </label>
                <select
                  id="testType"
                  {...register('testType')}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="free_mock">Free Mock (1 Lifetime Attempt)</option>
                  <option value="premium_mock">Premium Mock</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="durationMinutes"
                  className="block text-sm font-medium text-slate-700"
                >
                  Duration (Minutes)
                </label>
                <input
                  id="durationMinutes"
                  type="number"
                  {...register('durationMinutes', { valueAsNumber: true })}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="description" className="block text-sm font-medium text-slate-700">
                Description (Optional)
              </label>
              <textarea
                id="description"
                rows={3}
                {...register('description')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>

            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" {...register('publish')} className="h-4 w-4 rounded" />
              <span>Publish immediately after blueprint assembly</span>
            </label>

            <Button type="submit" isLoading={isSubmitting}>
              Assemble &amp; Save Mock Test
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
