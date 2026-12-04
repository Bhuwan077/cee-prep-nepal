import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, ShieldAlert, Gift, RotateCcw } from 'lucide-react';
import { SeoHead } from '@/components/seo/SeoHead';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  adminFetchStudents,
  adminGrantPromotionalAccess,
  adminResetFreeAttemptOverride,
  adminSetStudentSuspension,
} from '@/services/adminOps.service';
import type { Profile } from '@/types/domain.types';

export function AdminStudentsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedStudent, setSelectedStudent] = useState<Profile | null>(null);
  const [modalMode, setModalMode] = useState<'promo' | 'suspend' | 'reset_free' | null>(null);
  const [durationDays, setDurationDays] = useState(30);
  const [reason, setReason] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const { data, isLoading } = useQuery({
    queryKey: ['admin-students', search, page],
    queryFn: () => adminFetchStudents(search, page, 20),
  });

  const actionMutation = useMutation({
    mutationFn: async () => {
      if (!selectedStudent || !modalMode) return;
      if (modalMode === 'promo') {
        await adminGrantPromotionalAccess(selectedStudent.id, durationDays, reason);
      } else if (modalMode === 'suspend') {
        await adminSetStudentSuspension(
          selectedStudent.id,
          !selectedStudent.is_suspended,
          reason
        );
      } else if (modalMode === 'reset_free') {
        await adminResetFreeAttemptOverride(selectedStudent.id, reason);
      }
    },
    onSuccess: () => {
      setSelectedStudent(null);
      setModalMode(null);
      setReason('');
      setFeedback({ type: 'success', text: 'Administrative student action recorded.' });
      void queryClient.invalidateQueries({ queryKey: ['admin-students'] });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Action failed.',
      });
    },
  });

  const students = data?.items ?? [];

  return (
    <div className="space-y-6">
      <SeoHead
        title="Student Management"
        description="Search students, grant promotional access, suspend abusive accounts, and handle exceptional overrides."
        canonicalPath="/admin/students"
        noIndex
      />

      <div>
        <h1 className="text-2xl font-bold text-navy-800">Student Management</h1>
        <p className="mt-1 text-sm text-slate-600">
          Every promotional grant, suspension, and free-attempt override is recorded permanently in
          audit logs.
        </p>
      </div>

      {feedback && (
        <div
          className={
            feedback.type === 'success'
              ? 'rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900'
              : 'rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800'
          }
        >
          {feedback.text}
        </div>
      )}

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-slate-400" />
        <input
          type="search"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search student name or email..."
          className="w-full rounded-lg border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm"
        />
      </div>

      <Card>
        <CardContent className="overflow-x-auto p-0">
          {isLoading ? (
            <div className="p-8 text-sm text-slate-500">Loading students...</div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Program</th>
                  <th className="px-4 py-3">Free Mock</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((st) => (
                  <tr key={st.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-navy-800">{st.full_name}</p>
                      <p className="text-xs text-slate-500">{st.email}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone="neutral">{st.program?.name ?? 'MBBS'}</Badge>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {st.free_mock_consumed_at ? 'Consumed' : 'Eligible'}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={st.is_suspended ? 'danger' : 'success'}>
                        {st.is_suspended ? 'Suspended' : st.role}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex flex-wrap justify-end gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          leftIcon={<Gift className="h-3.5 w-3.5" />}
                          onClick={() => {
                            setSelectedStudent(st);
                            setModalMode('promo');
                          }}
                        >
                          Grant Promo
                        </Button>
                        {st.free_mock_consumed_at && (
                          <Button
                            size="sm"
                            variant="outline"
                            leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                            onClick={() => {
                              setSelectedStudent(st);
                              setModalMode('reset_free');
                            }}
                          >
                            Reset Free
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant={st.is_suspended ? 'secondary' : 'danger'}
                          leftIcon={<ShieldAlert className="h-3.5 w-3.5" />}
                          onClick={() => {
                            setSelectedStudent(st);
                            setModalMode('suspend');
                          }}
                        >
                          {st.is_suspended ? 'Unsuspend' : 'Suspend'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      {selectedStudent && modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <Card className="w-full max-w-md">
            <CardContent className="space-y-4 p-6">
              <h2 className="text-lg font-bold text-navy-800">
                {modalMode === 'promo'
                  ? `Grant Promotional Access (${selectedStudent.full_name})`
                  : modalMode === 'reset_free'
                    ? `Exceptional Free Attempt Override (${selectedStudent.full_name})`
                    : `${selectedStudent.is_suspended ? 'Unsuspend' : 'Suspend'} Account (${selectedStudent.full_name})`}
              </h2>

              {modalMode === 'promo' && (
                <div>
                  <label className="block text-sm font-medium text-slate-700">
                    Duration (Days)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={durationDays}
                    onChange={(e) => setDurationDays(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700">
                  Audit Reason (Required)
                </label>
                <textarea
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Provide detailed justification for audit trail (min 10 chars for overrides)..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setSelectedStudent(null);
                    setModalMode(null);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  isLoading={actionMutation.isPending}
                  disabled={reason.trim().length < 5}
                  onClick={() => actionMutation.mutate()}
                >
                  Confirm Action
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
