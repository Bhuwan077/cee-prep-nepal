import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Mail, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { SeoHead } from '@/components/seo/SeoHead';
import { Container } from '@/components/ui/Container';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { SUPPORT_EMAIL } from '@/lib/constants';

const contactSchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter your full name.'),
  email: z.string().trim().email('Please enter a valid email address.'),
  category: z.enum(['general', 'exam_technical', 'payment_verification', 'question_correction']),
  message: z.string().trim().min(15, 'Please describe your issue in at least 15 characters.'),
});

type ContactFormValues = z.infer<typeof contactSchema>;

export function ContactPage() {
  const [preparedMailto, setPreparedMailto] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      category: 'general',
    },
  });

  const onSubmit = (values: ContactFormValues) => {
    const subjectMap: Record<ContactFormValues['category'], string> = {
      general: 'General Inquiry',
      exam_technical: 'Exam Technical Failure Review',
      payment_verification: 'Payment Verification Support',
      question_correction: 'Question / Syllabus Correction',
    };
    const subject = encodeURIComponent(`[CEE Prep Nepal] ${subjectMap[values.category]}`);
    const body = encodeURIComponent(
      `Name: ${values.fullName}\nAccount Email: ${values.email}\nCategory: ${subjectMap[values.category]}\n\n${values.message}`
    );
    const mailtoHref = `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`;
    setPreparedMailto(mailtoHref);
    window.location.assign(mailtoHref);
  };

  return (
    <Container className="py-12 sm:py-16">
      <SeoHead
        title="Contact & Support"
        description="Contact CEE Prep Nepal support for payment verification, technical exam issues, or question bank corrections."
        canonicalPath="/contact"
      />

      <div className="mx-auto grid max-w-5xl gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <div className="space-y-2">
            <p className="text-sm font-semibold text-teal-700 uppercase">Support Desk</p>
            <h1 className="text-3xl font-extrabold tracking-tight text-navy-800">
              Contact CEE Prep Nepal
            </h1>
            <p className="text-sm leading-relaxed text-slate-600">
              Reach out for payment verification assistance, academic feedback on questions, or
              verified exam technical failures.
            </p>
          </div>

          <Card>
            <CardContent className="space-y-3 p-6 text-sm">
              <div className="flex items-center gap-2.5 font-semibold text-navy-800">
                <Mail className="h-5 w-5 text-medical-600" aria-hidden="true" />
                <span>Direct Support Email</span>
              </div>
              <p className="text-slate-600">
                Email us directly at{' '}
                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  className="font-semibold text-medical-600 underline"
                >
                  {SUPPORT_EMAIL}
                </a>
                .
              </p>
            </CardContent>
          </Card>

          <Card className="border-amber-200 bg-amber-50/70">
            <CardContent className="flex items-start gap-3 p-5 text-sm text-amber-950">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
              <div className="space-y-1">
                <h2 className="font-bold">Exceptional Technical Failure Policy</h2>
                <p className="text-xs leading-relaxed">
                  The free full mock test is strictly one attempt per account. If an unrecoverable
                  server outage affects an active attempt, email your registered address and attempt
                  ID for manual administrative audit.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Compose Support Request</CardTitle>
          </CardHeader>
          <CardContent>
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
                  placeholder="Aarav Sharma"
                />
                {errors.fullName && (
                  <p className="mt-1 text-xs text-red-600">{errors.fullName.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="email" className="block text-sm font-medium text-slate-700">
                  Registered Email
                </label>
                <input
                  id="email"
                  type="email"
                  {...register('email')}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
                  placeholder="student@example.com"
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="category" className="block text-sm font-medium text-slate-700">
                  Inquiry Category
                </label>
                <select
                  id="category"
                  {...register('category')}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
                >
                  <option value="general">General Inquiry</option>
                  <option value="payment_verification">Payment Verification</option>
                  <option value="exam_technical">Exam Technical Failure</option>
                  <option value="question_correction">Question / Answer Correction</option>
                </select>
              </div>

              <div>
                <label htmlFor="message" className="block text-sm font-medium text-slate-700">
                  Message
                </label>
                <textarea
                  id="message"
                  rows={5}
                  {...register('message')}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
                  placeholder="Include your attempt ID or payment reference if applicable."
                />
                {errors.message && (
                  <p className="mt-1 text-xs text-red-600">{errors.message.message}</p>
                )}
              </div>

              <Button type="submit" size="lg" className="w-full sm:w-auto">
                Open Email Draft to Support
              </Button>

              {preparedMailto && (
                <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                  <div>
                    <p className="font-semibold">Support email draft prepared.</p>
                    <p className="mt-1">
                      If your email client did not open automatically, click{' '}
                      <a href={preparedMailto} className="font-semibold underline">
                        here to launch mail draft
                      </a>{' '}
                      or send directly to {SUPPORT_EMAIL}.
                    </p>
                  </div>
                </div>
              )}
            </form>
          </CardContent>
        </Card>
      </div>
    </Container>
  );
}
