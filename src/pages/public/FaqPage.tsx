import { useState } from 'react';
import { ChevronDown, Link as LinkIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SeoHead } from '@/components/seo/SeoHead';
import { Container } from '@/components/ui/Container';
import { FAQ_ITEMS } from '@/lib/constants';
import { cn } from '@/lib/cn';

export function FaqPage() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <Container className="py-12 sm:py-16">
      <SeoHead
        title="Frequently Asked Questions"
        description="Answers about CEE Prep Nepal's free mock test, server-authoritative timing, negative marking, NPR subscription plans, and MEC independence."
        canonicalPath="/faq"
      />

      <div className="mx-auto max-w-3xl space-y-8">
        <div className="space-y-3">
          <p className="text-sm font-semibold text-teal-700 uppercase">Help Center</p>
          <h1 className="text-3xl font-extrabold tracking-tight text-navy-800 sm:text-4xl">
            Frequently Asked Questions
          </h1>
          <p className="text-sm text-slate-600 sm:text-base">
            Clear answers about free mock test eligibility, exam rules, payments, and subscriptions.
          </p>
        </div>

        <div className="space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={item.question}
                className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left font-semibold text-navy-800 hover:bg-slate-50 cursor-pointer"
                >
                  <span>{item.question}</span>
                  <ChevronDown
                    className={cn(
                      'h-5 w-5 shrink-0 text-slate-500 transition-transform',
                      isOpen && 'rotate-180'
                    )}
                    aria-hidden="true"
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-slate-100 px-6 py-4 text-sm leading-relaxed text-slate-600">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-700">
          Still need help?{' '}
          <Link
            to="/contact"
            className="inline-flex items-center gap-1 font-semibold text-medical-600 underline"
          >
            <span>Contact student support</span>
            <LinkIcon className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          .
        </div>
      </div>
    </Container>
  );
}
