import { cn } from '@/lib/utils';

export function BrandLogo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#181614] text-[#FAF8F4] shadow-[0_3px_10px_-2px_rgba(24,22,20,0.28)]">
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="8.5" stroke="#E5B24C" strokeWidth="1.6" opacity="0.7" />
          <path
            d="M15.8 8.2L13.5 13.5L8.2 15.8L10.5 10.5L15.8 8.2Z"
            fill="#FAF8F4"
            stroke="#FAF8F4"
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span className="font-display text-[15.5px] font-bold tracking-tight text-[#181614]">
        Disha<span className="font-medium text-[#787166]"> AI</span>
      </span>
    </span>
  );
}
