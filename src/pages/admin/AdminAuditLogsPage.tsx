import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { SeoHead } from '@/components/seo/SeoHead';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { adminFetchAuditLogs } from '@/services/adminOps.service';

export function AdminAuditLogsPage() {
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-audit-logs', page],
    queryFn: () => adminFetchAuditLogs(page, 30),
  });

  const logs = data?.items ?? [];

  return (
    <div className="space-y-6">
      <SeoHead
        title="Administrative Audit Logs"
        description="Immutable log of sensitive administrative actions."
        canonicalPath="/admin/audit-logs"
        noIndex
      />

      <div>
        <h1 className="text-2xl font-bold text-navy-800">Audit Logs</h1>
        <p className="mt-1 text-sm text-slate-600">
          Append-only record of payment verifications, subscription changes, question operations,
          and overrides.
        </p>
      </div>

      <Card>
        <CardContent className="overflow-x-auto p-0">
          {isLoading ? (
            <div className="p-8 text-sm text-slate-500">Loading audit logs...</div>
          ) : logs.length === 0 ? (
            <div className="p-8 text-sm text-slate-500">No audit records recorded yet.</div>
          ) : (
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Entity</th>
                  <th className="px-4 py-3">Reason / Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-semibold text-navy-800">{log.action}</td>
                    <td className="px-4 py-3 text-xs font-mono text-slate-600">
                      {log.entity_type} {log.entity_id ? `(${log.entity_id})` : ''}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">
                      {log.reason || JSON.stringify(log.new_values ?? {})}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>

      <div className="flex justify-end gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={page <= 1}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
        >
          Previous
        </Button>
        <Button size="sm" variant="outline" onClick={() => setPage((p) => p + 1)}>
          Next
        </Button>
      </div>
    </div>
  );
}
