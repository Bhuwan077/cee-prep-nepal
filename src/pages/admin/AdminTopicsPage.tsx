import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { SeoHead } from '@/components/seo/SeoHead';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { fetchSubjects, fetchTopics } from '@/services/catalog.service';
import { adminUpsertTopic } from '@/services/adminQuestions.service';

export function AdminTopicsPage() {
  const queryClient = useQueryClient();
  const [selectedSubject, setSelectedSubject] = useState('');
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [unit, setUnit] = useState('');
  const [error, setError] = useState<string | null>(null);

  const { data: subjects = [] } = useQuery({ queryKey: ['subjects'], queryFn: fetchSubjects });
  const { data: topics = [], isLoading } = useQuery({
    queryKey: ['topics'],
    queryFn: () => fetchTopics(),
  });

  const createMutation = useMutation({
    mutationFn: adminUpsertTopic,
    onSuccess: () => {
      setName('');
      setSlug('');
      setUnit('');
      setError(null);
      void queryClient.invalidateQueries({ queryKey: ['topics'] });
    },
    onError: (err) => setError(err instanceof Error ? err.message : 'Unable to save topic.'),
  });

  const filteredTopics = selectedSubject
    ? topics.filter((t) => t.subject_id === selectedSubject)
    : topics;

  const subjectLookup = new Map(subjects.map((s) => [s.id, s.name]));

  const handleAddTopic = () => {
    const targetSubjectId = selectedSubject || subjects[0]?.id;
    if (!targetSubjectId || !name.trim() || !slug.trim()) {
      setError('Subject, topic name, and slug are required.');
      return;
    }
    createMutation.mutate({
      subject_id: targetSubjectId,
      name,
      slug,
      syllabus_unit: unit,
      display_order: filteredTopics.length + 1,
      is_active: true,
    });
  };

  return (
    <div className="space-y-6">
      <SeoHead
        title="Manage Syllabus Topics"
        description="Manage MEC CEE syllabus topics per subject."
        canonicalPath="/admin/topics"
        noIndex
      />

      <div>
        <h1 className="text-2xl font-bold text-navy-800">Syllabus Topics</h1>
        <p className="mt-1 text-sm text-slate-600">
          Maintain database-driven syllabus topics aligned with MEC updates.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Add Syllabus Topic</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {error && <p className="text-xs text-red-600">{error}</p>}
          <div className="grid gap-3 sm:grid-cols-4">
            <select
              value={selectedSubject || subjects[0]?.id || ''}
              onChange={(e) => setSelectedSubject(e.target.value)}
              aria-label="Select subject for topic"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setSlug(
                  e.target.value
                    .trim()
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, '-')
                    .replace(/(^-|-$)/g, '')
                );
              }}
              placeholder="Topic Name"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="topic-slug"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="flex gap-2">
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="Unit (e.g. Unit 1)"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <Button isLoading={createMutation.isPending} onClick={handleAddTopic}>
                Add
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Configured Topics ({filteredTopics.length})</CardTitle>
          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            aria-label="Filter topics by subject"
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
          >
            <option value="">All Subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </CardHeader>
        <CardContent className="overflow-x-auto p-0">
          {isLoading ? (
            <div className="p-6 text-sm text-slate-500">Loading topics...</div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                <tr>
                  <th className="px-5 py-3">Subject</th>
                  <th className="px-5 py-3">Topic</th>
                  <th className="px-5 py-3">Slug</th>
                  <th className="px-5 py-3">Unit</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTopics.map((topic) => (
                  <tr key={topic.id}>
                    <td className="px-5 py-3 font-medium text-navy-800">
                      {subjectLookup.get(topic.subject_id) ?? 'Subject'}
                    </td>
                    <td className="px-5 py-3">{topic.name}</td>
                    <td className="px-5 py-3 font-mono text-xs text-slate-500">{topic.slug}</td>
                    <td className="px-5 py-3 text-xs text-slate-600">
                      {topic.syllabus_unit ?? '—'}
                    </td>
                    <td className="px-5 py-3">
                      <Badge tone={topic.is_active ? 'success' : 'neutral'}>
                        {topic.is_active ? 'Active' : 'Inactive'}
                      </Badge>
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
