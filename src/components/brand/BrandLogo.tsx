import { cn } from '@/lib/cn';

interface BrandLogoProps {
  variant?: 'dark' | 'light';
  showTagline?: boolean;
  className?: string;
}

/**
 * Original CEE Prep Nepal brand emblem (open book + medical cross).
 * Designed cleanly for both light and dark surfaces without any government insignia.
 */
export function BrandLogo({
  variant = 'dark',
  showTagline = false,
  className,
}: BrandLogoProps) {
  const isLight = variant === 'light';

  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        width="36"
        height="36"
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="64"
          height="64"
          rx="14"
          fill={isLight ? '#1E4B7A' : '#12345B'}
        />
        <path
          d="M16 24.5C16 21.4624 18.4624 19 21.5 19H31V45H21.5C18.4624 45 16 42.5376 16 39.5V24.5Z"
          fill="#2563EB"
          fillOpacity="0.4"
          stroke="#FFFFFF"
          strokeWidth="2.5"
        />
        <path
          d="M48 24.5C48 21.4624 45.5376 19 42.5 19H33V45H42.5C45.5376 45 48 42.5376 48 39.5V24.5Z"
          fill="#0D9488"
          fillOpacity="0.5"
          stroke="#FFFFFF"
          strokeWidth="2.5"
        />
        <path d="M32 16V48" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
        <path
          d="M27.5 31.5H36.5M32 27V36"
          stroke="#5EEAD4"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
      <span className="flex flex-col leading-tight">
        <span
          className={cn(
            'text-base font-bold tracking-tight sm:text-lg',
            isLight ? 'text-white' : 'text-navy-800'
          )}
        >
          CEE Prep <span className={isLight ? 'text-teal-300' : 'text-teal-600'}>Nepal</span>
        </span>
        {showTagline && (
          <span
            className={cn(
              'text-[11px] font-medium',
              isLight ? 'text-slate-300' : 'text-slate-500'
            )}
          >
            Independent MECEE-BL Practice
          </span>
        )}
      </span>
    </span>
  );
}
