import { Link } from 'react-router-dom';
import { SeoHead } from '@/components/seo/SeoHead';
import { Container } from '@/components/ui/Container';

export function NotFoundPage() {
  return (
    <Container className="flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <SeoHead
        title="Page Not Found"
        description="The requested page could not be found."
        canonicalPath="/404"
        noIndex
      />
      <p className="text-sm font-bold text-teal-700 uppercase">404 Error</p>
      <h1 className="mt-2 text-3xl font-extrabold text-navy-800">Page Not Found</h1>
      <p className="mt-3 max-w-md text-sm text-slate-600">
        The link you opened does not exist or may have moved. Return to the homepage to continue
        preparing.
      </p>
      <Link
        to="/"
        className="mt-6 inline-flex min-h-10 items-center justify-center rounded-lg bg-navy-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-900"
      >
        Back to Homepage
      </Link>
    </Container>
  );
}
