'use client';

import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export function EditorialCard({
  children,
  className,
  onClick,
}: {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className={cn(
        'editorial-card rounded-2xl transition-all duration-200 hover:border-[#CFC5B3]',
        className
      )}
    >
      {children}
    </div>
  );
}

/** Tactile badge sticker used sparingly for human, playful craft energy */
export function StickerPill({
  children,
  tone = 'sage',
  className,
}: {
  children: ReactNode;
  tone?: 'sage' | 'clay' | 'marigold' | 'ink';
  className?: string;
}) {
  const toneClass =
    tone === 'clay'
      ? 'bg-[#FBEDE7] border-[#E8BFAE] text-[#8E351A]'
      : tone === 'marigold'
        ? 'bg-[#FDF4DE] border-[#E7D099] text-[#7D520A]'
        : tone === 'ink'
          ? 'bg-[#181614] border-[#181614] text-[#F7F4ED]'
          : 'bg-[#E6F1EB] border-[#BBD6C6] text-[#1E4D3B]';

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12px] font-semibold tracking-tight shadow-[0_6px_16px_-8px_rgba(24,22,20,0.22)] whitespace-nowrap select-none',
        toneClass,
        className
      )}
    >
      {children}
    </span>
  );
}

export function AnimatedContent({
  children,
  className,
  delay = 0,
  y = 12,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0.92, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.35, delay: Math.min(delay, 0.16), ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function FadeRiseHeadline({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0.25, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
