import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { SeoHead } from '@/components/seo/SeoHead';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { fetchSubjects } from '@/services/catalog.service';
import { adminUpdateSubject } from '@/services/adminQuestions.service';
import type { Subject } from '@/types/domain.types';

export function AdminSubjectsPage() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Subject | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const { data: subjects = [], isLoading } = useQuery({
    queryKey: ['subjects'],
    queryFn: fetchSubjects,
  });

  const updateMutation = useMutation({
    mutationFn: (subject: Subject) =>
      adminUpdateSubject(subject.id, {
        name: subject.name,
        blueprint_question_count: subject.blueprint_question_count,
        blueprint_marks: subject.blueprint_marks,
        description: subject.description,
        is_active: subject.is_active,
      }),
    onSuccess: () => {
      setEditing(null);
      setMessage('Subject updated.');
      void queryClient.invalidateQueries({ queryKey: ['subjects'] });
    },
  });

  return (
    <div className="space-y-6">
      <SeoHead
        title="Manage Subjects"
        description="Configure MEC CEE subjects and exam blueprint counts."
        canonicalPath="/admin/subjects"
        noIndex
      />

      <div>
        <h1 className="text-2xl font-bold text-navy-800">Subjects &amp; Exam Blueprint</h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage official subject configurations and blueprint question distributions.
        </p>
      </div>

      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          {message}
        </div>
      )}

      <Card>
        <CardContent className="overflow-x-auto p-0">
          {isLoading ? (
            <div className="p-6 text-sm text-slate-500">Loading subjects...</div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                <tr>
                  <th className="px-5 py-3">Subject</th>
                  <th className="px-5 py-3">Slug</th>
                  <th className="px-5 py-3 text-right">Blueprint Questions</th>
                  <th className="px-5 py-3 text-right">Blueprint Marks</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {subjects.map((subject) => (
                  <tr key={subject.id}>
                    <td className="px-5 py-3.5 font-semibold text-navy-800">{subject.name}</td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-500">{subject.slug}</td>
                    <td className="px-5 py-3.5 text-right">{subject.blueprint_question_count}</td>
                    <td className="px-5 py-3.5 text-right">{subject.blueprint_marks}</td>
                    <td className="px-5 py-3.5">
                      <Badge tone={subject.is_active ? 'success' : 'neutral'}>
                        {subject.is_active ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <Button variant="outline" size="sm" onClick={() => setEditing(subject)}>
                        Edit
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      {editing && (
        <Card>
          <CardHeader>
            <CardTitle>Edit {editing.name}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-sm font-medium text-slate-700">Name</label>
                <input
                  type="text"
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Blueprint Questions
                </label>
                <input
                  type="number"
                  value={editing.blueprint_question_count}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      blueprint_question_count: Number(e.target.value),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700">Blueprint Marks</label>
                <input
                  type="number"
                  value={editing.blueprint_marks}
                  onChange={(e) =>
                    setEditing({ ...editing, blueprint_marks: Number(e.target.value) })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                isLoading={updateMutation.isPending}
                onClick={() => updateMutation.mutate(editing)}
              >
                Save Subject
              </Button>
              <Button variant="outline" onClick={() => setEditing(null)}>
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
