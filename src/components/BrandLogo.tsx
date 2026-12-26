import { cn } from '@/lib/utils';

export function BrandLogo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#163B2D] shadow-[0_3px_10px_-2px_rgba(22,59,45,0.34)]">
        <svg
          width="22"
          height="22"
          viewBox="0 0 120 120"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M 36 15 L 51 15 L 46 34 L 40 34 A 6 6 0 0 0 34 40 L 34 80 A 6 6 0 0 0 40 86 L 65.5 86 L 60.5 105 L 36 105 A 21 21 0 0 1 15 84 L 15 36 A 21 21 0 0 1 36 15 Z"
            fill="#FAF8F4"
          />
          <path
            d="M 84 105 L 69 105 L 74 86 L 80 86 A 6 6 0 0 0 86 80 L 86 40 A 6 6 0 0 0 80 34 L 54.5 34 L 59.5 15 L 84 15 A 21 21 0 0 1 105 36 L 105 84 A 21 21 0 0 1 84 105 Z"
            fill="#B9DFCD"
          />
          <rect
            x="47.5"
            y="47.5"
            width="25"
            height="25"
            rx="4.5"
            transform="rotate(45 60 60)"
            fill="#E5B24C"
          />
        </svg>
      </span>
      <span className="font-display text-[16px] tracking-[-0.03em] text-[#181614]">
        <span className="font-extrabold">Self</span>
        <span className="font-semibold text-[#1E4D3B]">Built</span>
      </span>
    </span>
  );
}
