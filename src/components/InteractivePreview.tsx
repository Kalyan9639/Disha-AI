'use client';

import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, Headphones, Lock, MessageCircle, Pause, Play } from 'lucide-react';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

type TabKey = 'paths' | 'roadmap' | 'thread';

const TABS: Array<{ key: TabKey; label: string; shortLabel: string }> = [
  { key: 'paths', label: '01 · Pick 1 path', shortLabel: '01 Path' },
  { key: 'roadmap', label: '02 · Practical roadmap', shortLabel: '02 Roadmap' },
  { key: 'thread', label: '03 · Audio & practice', shortLabel: '03 Audio' },
];

const CYCLE_MS = 5500;

export function InteractivePreview() {
  const [tabIndex, setTabIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [paused, setPaused] = useState(false);
  const [lang, setLang] = useState<'en' | 'hinglish'>('en');

  const tab = TABS[tabIndex].key;
  const isAutoPlaying = !paused;

  useEffect(() => {
    if (!isAutoPlaying) return;
    const timer = window.setInterval(() => {
      setDirection(1);
      setTabIndex((prev) => (prev + 1) % TABS.length);
    }, CYCLE_MS);
    return () => window.clearInterval(timer);
  }, [isAutoPlaying]);

  function selectTab(nextIdx: number) {
    setDirection(nextIdx >= tabIndex ? 1 : -1);
    setTabIndex(nextIdx);
  }

  return (
    <div className="editorial-card overflow-hidden rounded-[1.4rem]">
      {/* Animated Tab Header with sliding layoutId pill + active timer progress line */}
      <div className="flex items-center justify-between gap-2 border-b border-[#E5DFD2] bg-[#F1EDE4]/70 px-3 py-2.5 sm:px-6 sm:py-3">
        <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-1 overflow-x-auto sm:gap-1.5">
          {TABS.map((t, idx) => {
            const active = idx === tabIndex;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => selectTab(idx)}
                className={cn(
                  'relative shrink-0 overflow-hidden whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-semibold transition-colors sm:px-4 sm:text-[12.5px] cursor-pointer',
                  active ? 'text-[#FAF8F4]' : 'text-[#524D45] hover:bg-white/70 hover:text-[#181614]'
                )}
              >
                {active && (
                  <motion.span
                    layoutId="sample-journey-active-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-full bg-[#181614]"
                  />
                )}
                <span className="relative z-10 sm:hidden">{t.shortLabel}</span>
                <span className="relative z-10 hidden sm:inline">{t.label}</span>
                {active && isAutoPlaying && (
                  <motion.span
                    key={`progress-${tabIndex}`}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: CYCLE_MS / 1000, ease: 'linear' }}
                    style={{ transformOrigin: 'left' }}
                    className="absolute bottom-0 left-3 right-3 z-10 h-[2px] rounded-full bg-[#E5B24C]"
                  />
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? 'Resume auto preview' : 'Pause auto preview'}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#DDD5C5] bg-white px-2.5 text-[11px] font-medium text-[#524D45] hover:text-[#181614] sm:px-3 sm:text-[11.5px] cursor-pointer"
        >
          {paused ? (
            <>
              <Play className="h-3 w-3 fill-current" />
              <span className="hidden sm:inline">Resume</span>
            </>
          ) : (
            <>
              <Pause className="h-3 w-3" />
              <span className="hidden sm:inline">Auto</span>
            </>
          )}
        </button>
      </div>

      {/* Animated Slide Panels */}
      <div className="relative min-h-[270px] overflow-hidden p-4 sm:min-h-[295px] sm:p-7">
        <AnimatePresence mode="wait" custom={direction}>
          {tab === 'paths' && (
            <motion.div
              key="paths"
              custom={direction}
              initial={{ opacity: 0, x: direction * 26 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction * -26 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-3"
            >
              <p className="text-[13.5px] text-[#524D45]">
                Commit to <strong className="text-[#181614]">one focused path</strong>. The remaining options stay safely archived as read-only history inside your goal.
              </p>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="rounded-xl border-2 border-[#181614] bg-[#FDF4DF]/45 p-4">
                  <div className="flex items-center justify-between text-[11px] font-semibold">
                    <span className="text-[#8A5A0A]">COMMITTED PATH</span>
                    <span className="font-mono text-[#1D6A54]">₹80k–₹1.6L/mo</span>
                  </div>
                  <h4 className="mt-2 font-display text-[16px] font-bold text-[#181614]">
                    B2B Sales &amp; Account Growth Partner
                  </h4>
                  <p className="mt-1 text-[13px] text-[#4B463F]">
                    Runs discovery calls, handles objections, and closes retainers for Indian SaaS &amp; agency founders.
                  </p>
                </div>

                <div className="space-y-2 rounded-xl border border-[#E5DFD2] bg-[#F8F6F1] p-4">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#787166]">
                    <Lock className="h-3 w-3" />
                    SAVED AS HISTORY (READ-ONLY)
                  </span>
                  <ul className="space-y-1.5 text-[13px] text-[#787166]">
                    <li>· Operations &amp; Delivery Coordinator</li>
                    <li>· Customer Research Consultant</li>
                    <li>· Founder Distribution Lead</li>
                  </ul>
                </div>
              </div>
            </motion.div>
          )}

          {tab === 'roadmap' && (
            <motion.div
              key="roadmap"
              custom={direction}
              initial={{ opacity: 0, x: direction * 26 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction * -26 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
            >
              {[
                { p: '01', t: 'Foundations & Setup', d: 'Pick one sharp niche, define your outcome offer, build a manual tracker.' },
                { p: '02', t: 'Hands-on Craft', d: 'Step-by-step discovery scripts, pricing tables, and live call checklists.' },
                { p: '03', t: 'Proof & Selling', d: 'Handle real objections, run outreach sprints, and defend fees calmly.' },
                { p: '04', t: 'First Income', d: 'Onboard your first paying client cleanly and lock a weekly rhythm.' },
              ].map((item) => (
                <div
                  key={item.p}
                  className="rounded-xl border border-[#E5DFD2] bg-[#F8F6F1] p-4"
                >
                  <span className="font-mono text-[11px] font-semibold text-[#B87914]">
                    Stage {item.p}
                  </span>
                  <h4 className="mt-2 font-display text-[15px] font-bold text-[#181614]">
                    {item.t}
                  </h4>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-[#4B463F]">
                    {item.d}
                  </p>
                </div>
              ))}
            </motion.div>
          )}

          {tab === 'thread' && (
            <motion.div
              key="thread"
              custom={direction}
              initial={{ opacity: 0, x: direction * 26 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction * -26 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="grid grid-cols-1 gap-4 lg:grid-cols-2"
            >
              <div className="rounded-xl border border-[#E5DFD2] bg-[#F8F6F1] p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#8A5A0A]">
                    <Headphones className="h-3.5 w-3.5" />
                    Audio episode · 10 min
                  </span>
                  <div className="inline-flex rounded-full border border-[#D8D0C0] bg-white p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setLang('en')}
                      className={cn(
                        'rounded-full px-2.5 py-0.5 font-semibold cursor-pointer',
                        lang === 'en' ? 'bg-[#181614] text-white' : 'text-[#524D45]'
                      )}
                    >
                      EN
                    </button>
                    <button
                      type="button"
                      onClick={() => setLang('hinglish')}
                      className={cn(
                        'rounded-full px-2.5 py-0.5 font-semibold cursor-pointer',
                        lang === 'hinglish' ? 'bg-[#181614] text-white' : 'text-[#524D45]'
                      )}
                    >
                      Hinglish
                    </button>
                  </div>
                </div>
                <p className="mt-3 text-[13.5px] leading-relaxed text-[#181614]">
                  {lang === 'en'
                    ? '"When a founder says your fee is too high, do not flinch. Ask which outcome they want to remove from week one."'
                    : '"Jab founder bole ki fee zyada hai, ghabrao mat. Seedha poocho ki week one se kaunsa outcome hatana hai."'}
                </p>
                <div className="mt-4 flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#181614] text-[#E5B24C]">
                    <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
                  </span>
                  <div className="h-1.5 flex-1 rounded-full bg-[#DDD5C5]">
                    <div className="h-full w-2/5 rounded-full bg-[#181614]" />
                  </div>
                  <span className="font-mono text-[11px] text-[#787166]">4:12 / 10:00</span>
                </div>
              </div>

              <div className="space-y-2.5 rounded-xl border border-[#E5DFD2] bg-[#FFFFFF] p-4">
                <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#181614]">
                  <MessageCircle className="h-3.5 w-3.5 text-[#B87914]" />
                  Milestone reply thread
                </div>
                <p className="rounded-lg bg-[#F8F6F1] p-3 text-[13px] text-[#4B463F]">
                  Challenge: Reply to a client asking you to cut a ₹50k project to ₹25k on WhatsApp.
                </p>
                <div className="flex items-start gap-2 text-[12.5px] text-[#1D6A54]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    Reviewed against clear criteria: fee anchored, scope adjusted cleanly, next step confirmed.
                  </span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
