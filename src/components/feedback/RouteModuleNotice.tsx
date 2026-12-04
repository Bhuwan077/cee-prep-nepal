import { Link } from 'react-router-dom';
import { SeoHead } from '@/components/seo/SeoHead';
import { Container } from '@/components/ui/Container';
import { Card, CardContent } from '@/components/ui/Card';

interface RouteModuleNoticeProps {
  title: string;
  description: string;
  phaseLabel: string;
  path: string;
}

export function RouteModuleNotice({
  title,
  description,
  phaseLabel,
  path,
}: RouteModuleNoticeProps) {
  return (
    <Container className="py-12">
      <SeoHead title={title} description={description} canonicalPath={path} noIndex />
      <Card className="mx-auto max-w-2xl">
        <CardContent className="space-y-4 py-8">
          <span className="inline-flex rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-medical-700">
            {phaseLabel}
          </span>
          <h1 className="text-2xl font-bold text-navy-800">{title}</h1>
          <p className="text-sm leading-relaxed text-slate-600">{description}</p>
          <div className="pt-2">
            <Link
              to="/"
              className="text-sm font-semibold text-medical-600 hover:text-medical-700"
            >
              Return to homepage
            </Link>
          </div>
        </CardContent>
      </Card>
    </Container>
  );
}
