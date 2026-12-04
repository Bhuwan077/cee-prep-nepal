import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { SeoHead } from '@/components/seo/SeoHead';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/features/auth/AuthContext';
import { fetchActivePrograms, updateStudentProfile } from '@/services/auth.service';

const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.'),
  targetProgramId: z.string().uuid('Select a target program.'),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export function ProfilePage() {
  const { profile, refreshProfile } = useAuth();
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const { data: programs = [], isLoading: loadingPrograms } = useQuery({
    queryKey: ['programs'],
    queryFn: fetchActivePrograms,
    staleTime: 1000 * 60 * 30,
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: profile?.full_name ?? '',
      targetProgramId: profile?.target_program_id ?? '',
    },
  });

  useEffect(() => {
    if (profile) {
      reset({
        fullName: profile.full_name,
        targetProgramId: profile.target_program_id,
      });
    }
  }, [profile, reset]);

  const onSubmit = async (values: ProfileFormValues) => {
    if (!profile) return;
    setStatusMessage(null);
    try {
      await updateStudentProfile(profile.id, {
        full_name: values.fullName,
        target_program_id: values.targetProgramId,
      });
      await refreshProfile();
      setStatusMessage({ type: 'success', text: 'Profile updated successfully.' });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update profile.',
      });
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <SeoHead
        title="Student Profile"
        description="Manage your full name and target medical entrance program."
        canonicalPath="/dashboard/profile"
        noIndex
      />

      <div>
        <h1 className="text-2xl font-bold text-navy-800">Student Profile</h1>
        <p className="mt-1 text-sm text-slate-600">
          Update your display name or target entrance examination program.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Account Details</CardTitle>
          <CardDescription>
            Registered email: <span className="font-medium text-navy-800">{profile?.email}</span>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {statusMessage && (
            <div
              role="alert"
              className={
                statusMessage.type === 'success'
                  ? 'flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900'
                  : 'flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800'
              }
            >
              {statusMessage.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
              )}
              <span>{statusMessage.text}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div>
              <label htmlFor="fullName" className="block text-sm font-medium text-slate-700">
                Full Name
              </label>
              <input
                id="fullName"
                type="text"
                {...register('fullName')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
              />
              {errors.fullName && (
                <p className="mt-1 text-xs text-red-600">{errors.fullName.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="targetProgramId" className="block text-sm font-medium text-slate-700">
                Target Program
              </label>
              <select
                id="targetProgramId"
                disabled={loadingPrograms}
                {...register('targetProgramId')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
              >
                {programs.map((program) => (
                  <option key={program.id} value={program.id}>
                    {program.name} &mdash; {program.description || program.code}
                  </option>
                ))}
              </select>
              {errors.targetProgramId && (
                <p className="mt-1 text-xs text-red-600">{errors.targetProgramId.message}</p>
              )}
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 text-xs text-navy-900">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-medical-600" aria-hidden="true" />
              <span>
                Switching your target program between MBBS, BDS, and BSc Nursing does not reset or
                grant an additional free full-length mock test attempt.
              </span>
            </div>

            <Button type="submit" isLoading={isSubmitting}>
              Save Profile Changes
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
