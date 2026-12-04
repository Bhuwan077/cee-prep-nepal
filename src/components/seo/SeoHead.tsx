import { useEffect } from 'react';
import { APP_NAME, APP_URL } from '@/lib/constants';

interface SeoHeadProps {
  title: string;
  description: string;
  canonicalPath?: string;
  noIndex?: boolean;
  structuredData?: Record<string, unknown>;
}

function upsertMetaTag(attribute: 'name' | 'property', key: string, content: string) {
  let meta = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (!meta) {
    meta = document.createElement('meta');
    meta.setAttribute(attribute, key);
    document.head.appendChild(meta);
  }
  meta.setAttribute('content', content);
}

/**
 * Updates document title, meta tags, canonical link, robots policy, and JSON-LD schema.
 */
export function SeoHead({
  title,
  description,
  canonicalPath = '/',
  noIndex = false,
  structuredData,
}: SeoHeadProps) {
  useEffect(() => {
    const fullTitle = title.includes(APP_NAME) ? title : `${title} | ${APP_NAME}`;
    document.title = fullTitle;

    const normalizedPath = canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`;
    const canonicalUrl = `${APP_URL.replace(/\/$/, '')}${normalizedPath}`;

    upsertMetaTag('name', 'description', description);
    upsertMetaTag('name', 'robots', noIndex ? 'noindex, nofollow' : 'index, follow');
    upsertMetaTag('property', 'og:title', fullTitle);
    upsertMetaTag('property', 'og:description', description);
    upsertMetaTag('property', 'og:type', 'website');
    upsertMetaTag('property', 'og:url', canonicalUrl);

    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalUrl;

    const ldScriptId = 'cee-prep-structured-data';
    const existingScript = document.getElementById(ldScriptId);
    if (structuredData) {
      const script = existingScript ?? document.createElement('script');
      script.id = ldScriptId;
      script.setAttribute('type', 'application/ld+json');
      script.textContent = JSON.stringify(structuredData);
      if (!existingScript) {
        document.head.appendChild(script);
      }
    } else if (existingScript) {
      existingScript.remove();
    }
  }, [title, description, canonicalPath, noIndex, structuredData]);

  return null;
}
