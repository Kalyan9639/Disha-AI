'use client';

import { ChevronDown, Globe, Loader2 } from 'lucide-react';
import { LANGUAGES, type LangStyleKey } from '@/lib/languages';
import { cn } from '@/lib/utils';

export function LanguageSelector({
  value,
  onChange,
  loading = false,
  compact = false,
  className,
}: {
  value: LangStyleKey;
  onChange: (lang: LangStyleKey) => void;
  loading?: boolean;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'relative inline-flex min-w-0 max-w-full items-center gap-2 rounded-full border border-[#D8D0C0] bg-[#FFFFFF] px-3 text-[#181614] transition-colors hover:border-[#1E4D3B]/45',
        compact ? 'h-9 text-xs sm:h-8' : 'h-10 text-[13px] sm:h-9.5',
        className
      )}
    >
      {loading ? (
        <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#1E4D3B]" />
      ) : (
        <Globe className="h-3.5 w-3.5 shrink-0 text-[#787166]" />
      )}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as LangStyleKey)}
        disabled={loading}
        aria-label="Choose language or code-mix style"
        style={{ WebkitAppearance: 'none', MozAppearance: 'none', appearance: 'none' }}
        className="w-full min-w-0 truncate bg-transparent pr-5 font-medium text-[#181614] outline-none cursor-pointer disabled:cursor-not-allowed"
      >
        <optgroup label="Default & Code-Mix" className="bg-white text-[#524D45]">
          {LANGUAGES.filter((l) => l.key === 'en-IN' || l.isCodeMix).map((lang) => (
            <option key={lang.key} value={lang.key} className="bg-white text-[#181614]">
              {lang.nativeLabel}
            </option>
          ))}
        </optgroup>
        <optgroup label="Indian Languages (Colloquial)" className="bg-white text-[#524D45]">
          {LANGUAGES.filter((l) => l.key !== 'en-IN' && !l.isCodeMix).map((lang) => (
            <option key={lang.key} value={lang.key} className="bg-white text-[#181614]">
              {lang.label} ({lang.nativeLabel})
            </option>
          ))}
        </optgroup>
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 h-3.5 w-3.5 text-[#787166]" />
    </div>
  );
}
