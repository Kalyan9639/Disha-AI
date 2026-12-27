'use client';

import { Ban, CheckCircle2, Headphones, MessageSquareText } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { EditorialCard } from './ui/motion-primitives';

const LANE_ITEMS = [
  'Customer discovery & positioning',
  'Operations & workflow design',
  'B2B outbound & closing',
  'Retention & account leadership',
  'Creator distribution strategy',
  'Pricing & scope negotiation',
  'Independent consulting systems',
  'Practical client onboarding',
];

const LANG_DEMOS = [
  { label: 'English', line: 'Do not lower your fee under pressure. Adjust the scope instead.' },
  { label: 'Hinglish', line: 'Pressure mein apna rate mat girao. Seedha scope adjust karo.' },
  { label: 'Tenglish', line: 'Client adigaru ani ventane price thagginchakandi. Scope tune cheyyandi.' },
  { label: 'हिन्दी', line: 'दबाव में अपनी फीस कम मत कीजिए। उसकी जगह काम का दायरा बदल दीजिए।' },
  { label: 'తెలుగు', line: 'ఒత్తిడిలో మీ ఫీజును తగ్గించకండి. బదులుగా పని పరిధిని సర్దుబాటు చేయండి.' },
];

export function ModernLanesMarquee() {
  const doubled = [...LANE_ITEMS, ...LANE_ITEMS];
  return (
    <div className="overflow-hidden border-b border-[#E4DDD0] bg-[#EFEAE0]/55 py-4">
      <div className="marquee-track items-center gap-3">
        {doubled.map((item, i) => (
          <span
            key={`${item}-${i}`}
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-[#DDD5C5] bg-white/85 px-4 py-1.5 text-[12.5px] font-medium text-[#4B463F]"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#B87914]" />
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

export function BentoShowcase() {
  const [langIdx, setLangIdx] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setLangIdx((prev) => (prev + 1) % LANG_DEMOS.length);
    }, 3200);
    return () => window.clearInterval(id);
  }, []);

  const currentLang = LANG_DEMOS[langIdx];

  return (
    <div className="grid grid-cols-1 gap-3.5 sm:gap-4 md:grid-cols-12">
      {/* Tile 1: Outdated-gig filter */}
      <EditorialCard className="p-5 sm:p-6 md:col-span-7">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#EAD4A2] bg-[#FDF4DF] px-2.5 py-1 text-[11px] font-semibold text-[#8A5A0A]">
          <Ban className="h-3 w-3" />
          2026 relevance filter
        </span>
        <h3 className="mt-3.5 font-display text-[19px] font-bold tracking-tight text-[#181614]">
          Skips outdated commodity gigs automatically
        </h3>
        <p className="mt-1.5 max-w-md text-[13.5px] leading-relaxed text-[#524D45]">
          Low-barrier jobs like basic copywriting or data entry are replaced fastest. SelfBuilt pushes toward human judgment, accountability, and craft.
        </p>
        <div className="mt-5 flex flex-wrap gap-2 text-[12px]">
          <span className="rounded-lg bg-[#EFEAE0] px-2.5 py-1.5 text-[#787166] line-through">
            Basic copywriting
          </span>
          <span className="rounded-lg bg-[#EFEAE0] px-2.5 py-1.5 text-[#787166] line-through">
            Manual data entry
          </span>
          <span className="rounded-lg border border-[#BBD6C6] bg-[#E6F1EB] px-2.5 py-1.5 font-semibold text-[#1E4D3B]">
            + Stakeholder discovery
          </span>
          <span className="rounded-lg border border-[#BBD6C6] bg-[#E6F1EB] px-2.5 py-1.5 font-semibold text-[#1E4D3B]">
            + Pricing & closing
          </span>
        </div>
      </EditorialCard>

      {/* Tile 2: Authentic Audio Studio */}
      <EditorialCard className="p-5 sm:p-6 md:col-span-5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F1EB] px-2.5 py-1 text-[11px] font-semibold text-[#1E4D3B]">
          <Headphones className="h-3 w-3" />
          5, 10, or 15 min episodes
        </span>
        <h3 className="mt-3.5 font-display text-[19px] font-bold tracking-tight text-[#181614]">
          Listen instead of staring at a wall of text
        </h3>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#524D45]">
          Click once to turn any lesson into a natural 5, 10, or 15 minute episode in your language — saved automatically in your Audio library.
        </p>
        <div className="mt-5 flex items-end gap-1 rounded-xl border border-[#E5DFD2] bg-[#F8F6F1] px-4 py-3 h-14">
          {[0.4, 0.75, 0.55, 0.9, 0.65, 0.85, 0.45, 1, 0.6, 0.8, 0.5, 0.7, 0.92, 0.48, 0.72].map(
            (h, i) => (
              <span
                key={i}
                className="eq-bar w-1.5 flex-1 rounded-full bg-[#181614]"
                style={{
                  height: `${Math.round(h * 100)}%`,
                  animationDelay: `${(i * 0.08).toFixed(2)}s`,
                  opacity: 0.45 + h * 0.5,
                }}
              />
            )
          )}
        </div>
      </EditorialCard>

      {/* Tile 3: Language Switcher */}
      <EditorialCard className="p-5 sm:p-6 md:col-span-5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF4DE] px-2.5 py-1 text-[11px] font-semibold text-[#7D520A]">
          13 language styles
        </span>
        <h3 className="mt-3.5 font-display text-[19px] font-bold tracking-tight text-[#181614]">
          Learn in the language you actually think in
        </h3>
        <div className="mt-4 min-h-[104px] overflow-hidden rounded-xl border border-[#E4DDD0] bg-[#F7F4ED] p-4">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={currentLang.label}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            >
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#1E4D3B]">
                {currentLang.label}
              </span>
              <p className="mt-1.5 text-[14px] leading-relaxed text-[#181614]">
                &ldquo;{currentLang.line}&rdquo;
              </p>
            </motion.div>
          </AnimatePresence>
        </div>
      </EditorialCard>

      {/* Tile 4: Practical Thread Assessment */}
      <EditorialCard className="p-5 sm:p-6 md:col-span-7">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EFEAE0] px-2.5 py-1 text-[11px] font-semibold text-[#4B463F]">
          <MessageSquareText className="h-3 w-3" />
          Honest milestone threads
        </span>
        <h3 className="mt-3.5 font-display text-[19px] font-bold tracking-tight text-[#181614]">
          Practice key milestones inside a real reply thread
        </h3>
        <p className="mt-1.5 max-w-lg text-[13.5px] leading-relaxed text-[#524D45]">
          No pointless quizzes on simple concepts. Only high-impact lessons open a practical challenge with direct feedback, ideal benchmarks, and live Q&amp;A.
        </p>
        <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#E4DDD0] bg-[#F7F4ED] p-3.5">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1E4D3B]" />
          <p className="text-[13px] leading-relaxed text-[#4B463F]">
            &ldquo;Strong pushback. You held the ₹45,000 anchor and offered a smaller sprint instead of cutting your fee.&rdquo;
          </p>
        </div>
      </EditorialCard>
    </div>
  );
}
