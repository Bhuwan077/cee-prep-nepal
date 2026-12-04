import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Eye, EyeOff } from 'lucide-react';
import { SeoHead } from '@/components/seo/SeoHead';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { adminFetchTests, adminToggleTestPublish } from '@/services/exam.service';
import { useState } from 'react';

export function AdminTestsPage() {
  const queryClient = useQueryClient();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data: tests = [], isLoading } = useQuery({
    queryKey: ['admin-tests'],
    queryFn: adminFetchTests,
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, next }: { id: string; next: boolean }) =>
      adminToggleTestPublish(id, next),
    onSuccess: () => {
      setErrorMsg(null);
      void queryClient.invalidateQueries({ queryKey: ['admin-tests'] });
    },
    onError: (err) => setErrorMsg(err instanceof Error ? err.message : 'Action failed.'),
  });

  return (
    <div className="space-y-6">
      <SeoHead
        title="Manage Mock Examinations"
        description="Create, validate, and publish MEC CEE mock examinations."
        canonicalPath="/admin/tests"
        noIndex
      />

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-navy-800">Mock Examinations</h1>
          <p className="mt-1 text-sm text-slate-600">
            Exactly one Free Mock Test can be published at a time; Premium mocks support unlimited
            published sets.
          </p>
        </div>
        <Link
          to="/admin/tests/create"
          className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-navy-800 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-900"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Create Mock Test</span>
        </Link>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {errorMsg}
        </div>
      )}

      <Card>
        <CardContent className="overflow-x-auto p-0">
          {isLoading ? (
            <div className="p-8 text-center text-sm text-slate-500">Loading tests...</div>
          ) : tests.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No mock examinations created yet. Ensure published questions satisfy the 200-question
              blueprint before creating one.
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                <tr>
                  <th className="px-5 py-3">Title</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3 text-right">Questions</th>
                  <th className="px-5 py-3 text-right">Duration</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tests.map((test) => (
                  <tr key={test.id}>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-navy-800">{test.title}</p>
                      <p className="text-xs text-slate-500">{test.slug}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge tone={test.test_type === 'free_mock' ? 'teal' : 'primary'}>
                        {test.test_type === 'free_mock' ? 'Free Mock' : 'Premium Mock'}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right">{test.total_questions}</td>
                    <td className="px-5 py-3.5 text-right">{test.duration_minutes} min</td>
                    <td className="px-5 py-3.5">
                      <Badge tone={test.is_published ? 'success' : 'neutral'}>
                        {test.is_published ? 'Published' : 'Draft'}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        leftIcon={
                          test.is_published ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )
                        }
                        isLoading={toggleMutation.isPending}
                        onClick={() =>
                          toggleMutation.mutate({ id: test.id, next: !test.is_published })
                        }
                      >
                        {test.is_published ? 'Unpublish' : 'Publish'}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
