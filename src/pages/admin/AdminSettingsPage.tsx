import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { SeoHead } from '@/components/seo/SeoHead';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { adminFetchPlatformSettings, adminUpdatePlatformSetting } from '@/services/adminOps.service';

export function AdminSettingsPage() {
  const queryClient = useQueryClient();
  const [draftJson, setDraftJson] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const { data: settings = [], isLoading } = useQuery({
    queryKey: ['admin-platform-settings'],
    queryFn: adminFetchPlatformSettings,
  });

  const saveMutation = useMutation({
    mutationFn: ({ key, raw }: { key: string; raw: string }) => {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      return adminUpdatePlatformSetting(key, parsed);
    },
    onSuccess: (_res, vars) => {
      setFeedback({ type: 'success', text: `Saved setting "${vars.key}".` });
      void queryClient.invalidateQueries({ queryKey: ['admin-platform-settings'] });
    },
    onError: (err) => {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Invalid JSON or save error.',
      });
    },
  });

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <SeoHead
        title="Platform Configuration"
        description="Manage bank transfer instructions, maintenance toggles, and public platform settings."
        canonicalPath="/admin/settings"
        noIndex
      />

      <div>
        <h1 className="text-2xl font-bold text-navy-800">Platform Settings</h1>
        <p className="mt-1 text-sm text-slate-600">
          Update bank transfer account details and platform configuration stored in PostgreSQL.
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

      {isLoading ? (
        <div className="p-8 text-sm text-slate-500">Loading settings...</div>
      ) : (
        <div className="space-y-4">
          {settings.map((setting) => {
            const valueText = draftJson[setting.key] ?? JSON.stringify(setting.value, null, 2);
            return (
              <Card key={setting.key}>
                <CardHeader>
                  <CardTitle className="font-mono text-base">{setting.key}</CardTitle>
                  {setting.description && (
                    <CardDescription>{setting.description}</CardDescription>
                  )}
                </CardHeader>
                <CardContent className="space-y-3">
                  <textarea
                    rows={6}
                    value={valueText}
                    onChange={(e) =>
                      setDraftJson((prev) => ({ ...prev, [setting.key]: e.target.value }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 p-3 font-mono text-xs text-slate-900"
                  />
                  <Button
                    size="sm"
                    isLoading={saveMutation.isPending}
                    onClick={() => saveMutation.mutate({ key: setting.key, raw: valueText })}
                  >
                    Save Configuration
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
