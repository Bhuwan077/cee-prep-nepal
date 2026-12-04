import katex from 'katex';
import 'katex/dist/katex.min.css';

interface MathTextProps {
  text: string;
}

const MATH_TOKEN_REGEX = /(\$\$[\s\S]+?\$\$|\$(?:\\.|[^$\n])+?\$)/g;

/**
 * Renders mixed plain text and inline/display LaTeX ($...$ / $$...$$) via KaTeX.
 * Leaves non-math strings untouched and disables untrusted KaTeX HTML macros.
 */
export function MathText({ text }: MathTextProps) {
  if (!text || !text.includes('$')) {
    return <>{text}</>;
  }

  const parts = text.split(MATH_TOKEN_REGEX);
  return (
    <>
      {parts.map((part, idx) => {
        if (!part) return null;

        const isDisplay = part.startsWith('$$') && part.endsWith('$$') && part.length > 4;
        const isInline =
          !isDisplay && part.startsWith('$') && part.endsWith('$') && part.length > 2;

        if (!isDisplay && !isInline) {
          return <span key={idx}>{part}</span>;
        }

        const expr = isDisplay ? part.slice(2, -2) : part.slice(1, -1);
        const html = katex.renderToString(expr, {
          displayMode: isDisplay,
          throwOnError: false,
          strict: 'ignore',
          trust: false,
        });

        return (
          <span
            key={idx}
            className={isDisplay ? 'my-2 block overflow-x-auto' : 'inline-block align-baseline'}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      })}
    </>
  );
}
