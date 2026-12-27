'use client';

import { Check, Headphones, Map, Pause, Play } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

const MINI_TASKS = [
  { num: '01', label: 'Pick one focused buyer problem', done: true },
  { num: '02', label: 'Draft a 3-line outreach message', active: true },
  { num: '03', label: 'Handle a ₹50k fee pushback', done: false },
  { num: '04', label: 'Close your first paying sprint', done: false },
];

const WAVE_BARS = [
  0.35, 0.72, 0.52, 0.94, 0.62, 0.85, 0.42, 0.98, 0.58, 0.78, 0.48, 0.88, 0.64,
  0.4, 0.76, 0.54, 0.9, 0.45,
];

/**
 * Hero product preview:
 * - Desktop (lg+): Tactile layered tilted Roadmap + floating Audio Episode cards.
 * - Mobile (<lg): Compact interactive Pocket Studio Deck — same brand, cards, quote,
 *   waveform, EN/HI-EN toggle, and "13 Indian styles" badge, re-composed horizontally
 *   so it sits cleanly inside the hero without awkwardly dumping crooked cards below.
 */
export function HeroShowcaseVisual() {
  const [playing, setPlaying] = useState(true);
  const [lang, setLang] = useState<'en' | 'hinglish'>('hinglish');
  const [mobileDeck, setMobileDeck] = useState<'audio' | 'roadmap'>('roadmap');
  const [userInteracted, setUserInteracted] = useState(false);

  // Gently showcase both cards on mobile until the user taps anything
  useEffect(() => {
    if (userInteracted) return;
    const id = window.setInterval(() => {
      setMobileDeck((prev) => (prev === 'roadmap' ? 'audio' : 'roadmap'));
    }, 4500);
    return () => window.clearInterval(id);
  }, [userInteracted]);

  function selectMobileDeck(next: 'audio' | 'roadmap') {
    setUserInteracted(true);
    setMobileDeck(next);
  }

  return (
    <>
      {/* ── MOBILE (< lg): Compact Interactive Pocket Studio Deck ── */}
      <div className="lg:hidden">
        <div className="relative rounded-2xl border border-[#E5DFD2] bg-[#F1EDE4]/85 p-3">
          {/* Deck Header: Segmented card switcher + "13 Indian styles" badge */}
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <div className="inline-flex rounded-full border border-[#DFD8CA] bg-white/90 p-0.5 text-[11.5px] font-semibold">
              <button
                type="button"
                onClick={() => selectMobileDeck('roadmap')}
                className={cn(
                  'relative inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 transition-colors cursor-pointer',
                  mobileDeck === 'roadmap'
                    ? 'text-[#FAF8F4]'
                    : 'text-[#524D45] hover:text-[#181614]'
                )}
              >
                {mobileDeck === 'roadmap' && (
                  <motion.span
                    layoutId="mobile-hero-deck-pill"
                    transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                    className="absolute inset-0 rounded-full bg-[#181614]"
                  />
                )}
                <Map className="relative z-10 h-3 w-3" />
                <span className="relative z-10">Roadmap</span>
              </button>
              <button
                type="button"
                onClick={() => selectMobileDeck('audio')}
                className={cn(
                  'relative inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 transition-colors cursor-pointer',
                  mobileDeck === 'audio'
                    ? 'text-[#FAF8F4]'
                    : 'text-[#524D45] hover:text-[#181614]'
                )}
              >
                {mobileDeck === 'audio' && (
                  <motion.span
                    layoutId="mobile-hero-deck-pill"
                    transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                    className="absolute inset-0 rounded-full bg-[#181614]"
                  />
                )}
                <Headphones className="relative z-10 h-3 w-3" />
                <span className="relative z-10">Audio</span>
              </button>
            </div>

            <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-[#BBE0D3] bg-[#E7F4EF] px-2.5 py-0.5 text-[10.5px] font-bold text-[#1D6A54]">
              13 Indian styles
            </span>
          </div>

          {/* Stacked peeking sheet effect */}
          <div className="relative pb-1.5">
            <div
              aria-hidden
              className="absolute inset-x-2.5 bottom-0 top-2.5 rounded-xl border border-[#DFD8CA] bg-[#FCFBF8]/90"
            />
            <div className="relative overflow-hidden rounded-xl border border-[#DDD5C5] bg-white p-3.5 min-h-[154px] flex flex-col justify-center shadow-[0_12px_28px_-18px_rgba(24,22,20,0.22)]">
              <AnimatePresence mode="wait" initial={false}>
                {mobileDeck === 'roadmap' ? (
                  <motion.div
                    key="mobile-roadmap"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <div className="flex items-center justify-between border-b border-[#EFEAE0] pb-2">
                      <div className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-[#1D6A54]" />
                        <span className="text-[12px] font-bold text-[#181614]">
                          Committed roadmap
                        </span>
                      </div>
                      <span className="font-mono text-[10.5px] font-medium text-[#787166]">
                        1 of 4 done
                      </span>
                    </div>

                    <ul className="mt-2 grid grid-cols-1 gap-1">
                      {MINI_TASKS.map((task) => (
                        <li
                          key={task.num}
                          className={cn(
                            'flex items-center gap-2 rounded-lg px-2 py-1 text-[12px]',
                            task.active
                              ? 'bg-[#FDF4DF]/85 font-semibold text-[#181614]'
                              : 'text-[#524D45]'
                          )}
                        >
                          <span
                            className={cn(
                              'flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full',
                              task.done
                                ? 'bg-[#1D6A54] text-white'
                                : task.active
                                  ? 'border-2 border-[#B87914] bg-white'
                                  : 'border border-[#D5CEC0] bg-white'
                            )}
                          >
                            {task.done && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                          </span>
                          <span
                            className={cn(
                              'truncate',
                              task.done && 'line-through text-[#8E8679]'
                            )}
                          >
                            {task.label}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                ) : (
                  <motion.div
                    key="mobile-audio"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className="py-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl border border-[#EAD4A2] bg-[#FDF4DF] text-[#9A6310]">
                          <Headphones className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-display text-[13px] font-bold leading-tight text-[#181614]">
                            Hold your fee calmly
                          </p>
                          <p className="mt-0.5 font-mono text-[10px] text-[#787166]">
                            10 min · Audio episode
                          </p>
                        </div>
                      </div>

                      <div className="inline-flex shrink-0 rounded-full border border-[#E5DFD2] bg-[#F8F6F1] p-0.5 text-[10px] font-semibold">
                        <button
                          type="button"
                          onClick={() => {
                            setUserInteracted(true);
                            setLang('en');
                          }}
                          className={cn(
                            'rounded-full px-2 py-0.5 transition-colors cursor-pointer',
                            lang === 'en' ? 'bg-[#181614] text-white' : 'text-[#6B6358]'
                          )}
                        >
                          EN
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setUserInteracted(true);
                            setLang('hinglish');
                          }}
                          className={cn(
                            'rounded-full px-2 py-0.5 transition-colors cursor-pointer',
                            lang === 'hinglish'
                              ? 'bg-[#181614] text-white'
                              : 'text-[#6B6358]'
                          )}
                        >
                          HI-EN
                        </button>
                      </div>
                    </div>

                    <p className="mt-3 text-[12.5px] leading-relaxed text-[#524D45]">
                      {lang === 'hinglish'
                        ? '“Rate mat girao. Seedha scope adjust karo.”'
                        : '“Don’t cut your rate. Adjust the scope instead.”'}
                    </p>

                    <div className="mt-3.5 flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setUserInteracted(true);
                          setPlaying((p) => !p);
                        }}
                        aria-label={
                          playing ? 'Pause preview waveform' : 'Play preview waveform'
                        }
                        className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-full bg-[#181614] text-[#FAF8F4] transition-transform active:scale-95 cursor-pointer"
                      >
                        {playing ? (
                          <Pause className="h-3.5 w-3.5 fill-current" />
                        ) : (
                          <Play className="h-3.5 w-3.5 fill-current ml-0.5 text-[#E5B24C]" />
                        )}
                      </button>

                      <div className="flex h-7 flex-1 items-center gap-[3px]">
                        {WAVE_BARS.slice(0, 16).map((h, i) => (
                          <span
                            key={i}
                            className={cn(
                              'w-1 flex-1 rounded-full transition-colors',
                              i < 9 ? 'bg-[#181614]' : 'bg-[#DDD5C5]',
                              playing && 'eq-bar'
                            )}
                            style={{
                              height: `${Math.round(h * 100)}%`,
                              animationDelay: `${(i * 0.07).toFixed(2)}s`,
                              animationPlayState: playing ? 'running' : 'paused',
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Subtle progress dots showing the 2 interactive cards */}
          <div className="mt-2 flex items-center justify-center gap-1.5">
            {(['roadmap', 'audio'] as const).map((key) => (
              <button
                key={key}
                type="button"
                aria-label={`Show ${key} preview`}
                onClick={() => selectMobileDeck(key)}
                className={cn(
                  'h-1.5 rounded-full transition-all cursor-pointer',
                  mobileDeck === key ? 'w-5 bg-[#181614]' : 'w-1.5 bg-[#C9C0B1]'
                )}
              />
            ))}
          </div>
        </div>
      </div>

      {/* ── DESKTOP (lg+): Preserved Tactile Layered Cards ── */}
      <div className="relative mx-auto hidden w-full max-w-[460px] py-8 lg:block">
        {/* Subtle framed studio mat behind the floating cards */}
        <div
          aria-hidden
          className="absolute inset-x-4 bottom-2 top-2 rounded-[2rem] border border-[#E5DFD2] bg-[#F1EDE4]/80"
        />

        {/* BACK CARD: Minimal Roadmap Sheet */}
        <motion.div
          initial={{ opacity: 0.35, y: 16, rotate: -2.2 }}
          animate={{ opacity: 1, y: 0, rotate: -2.2 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 mr-12 rounded-2xl border border-[#DFD8CA] bg-[#FCFBF8] p-5 shadow-[0_14px_34px_-18px_rgba(24,22,20,0.18)]"
        >
          <div className="flex items-center justify-between border-b border-[#EFEAE0] pb-3">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[#1D6A54]" />
              <span className="text-[12.5px] font-bold text-[#181614]">
                Committed roadmap
              </span>
            </div>
            <span className="font-mono text-[11px] font-medium text-[#787166]">
              1 of 4 done
            </span>
          </div>

          <ul className="mt-3.5 space-y-2.5">
            {MINI_TASKS.map((task) => (
              <li
                key={task.num}
                className={cn(
                  'flex items-center gap-3 rounded-xl px-2.5 py-2 text-[13px]',
                  task.active
                    ? 'bg-[#FDF4DF]/80 font-semibold text-[#181614]'
                    : 'text-[#524D45]'
                )}
              >
                <span
                  className={cn(
                    'flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px]',
                    task.done
                      ? 'bg-[#1D6A54] text-white'
                      : task.active
                        ? 'border-2 border-[#B87914] bg-white'
                        : 'border border-[#D5CEC0] bg-white'
                  )}
                >
                  {task.done && <Check className="h-3 w-3 stroke-[2.8]" />}
                </span>
                <span
                  className={cn('truncate', task.done && 'line-through text-[#8E8679]')}
                >
                  {task.label}
                </span>
              </li>
            ))}
          </ul>
        </motion.div>

        {/* FRONT CARD: Interactive Floating Audio Episode */}
        <motion.div
          initial={{ opacity: 0.4, y: 24, rotate: 1.4 }}
          animate={{ opacity: 1, y: [0, -5, 0], rotate: 1.4 }}
          transition={{
            opacity: { duration: 0.5, delay: 0.12 },
            y: { duration: 6.5, repeat: Infinity, ease: 'easeInOut', delay: 0.6 },
          }}
          className="relative z-20 -mt-7 ml-14 rounded-2xl border border-[#DDD5C5] bg-white p-5 shadow-[0_22px_48px_-20px_rgba(24,22,20,0.24)]"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#EAD4A2] bg-[#FDF4DF] text-[#9A6310]">
                <Headphones className="h-4 w-4" />
              </span>
              <div>
                <p className="font-display text-[13.5px] font-bold leading-tight text-[#181614]">
                  Hold your fee calmly
                </p>
                <p className="mt-0.5 font-mono text-[10.5px] text-[#787166]">
                  10 min · Audio episode
                </p>
              </div>
            </div>

            <div className="inline-flex rounded-full border border-[#E5DFD2] bg-[#F8F6F1] p-0.5 text-[10.5px] font-semibold">
              <button
                type="button"
                onClick={() => setLang('en')}
                className={cn(
                  'rounded-full px-2 py-0.5 transition-colors cursor-pointer',
                  lang === 'en' ? 'bg-[#181614] text-white' : 'text-[#6B6358]'
                )}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang('hinglish')}
                className={cn(
                  'rounded-full px-2 py-0.5 transition-colors cursor-pointer',
                  lang === 'hinglish' ? 'bg-[#181614] text-white' : 'text-[#6B6358]'
                )}
              >
                HI-EN
              </button>
            </div>
          </div>

          <p className="mt-3 text-[12.5px] leading-relaxed text-[#524D45]">
            {lang === 'hinglish'
              ? '“Rate mat girao. Seedha scope adjust karo.”'
              : '“Don’t cut your rate. Adjust the scope instead.”'}
          </p>

          <div className="mt-3.5 flex items-center gap-3">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              aria-label={playing ? 'Pause preview waveform' : 'Play preview waveform'}
              className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-full bg-[#181614] text-[#FAF8F4] transition-transform active:scale-95 cursor-pointer"
            >
              {playing ? (
                <Pause className="h-3.5 w-3.5 fill-current" />
              ) : (
                <Play className="h-3.5 w-3.5 fill-current ml-0.5 text-[#E5B24C]" />
              )}
            </button>

            <div className="flex h-7 flex-1 items-center gap-[3px]">
              {WAVE_BARS.map((h, i) => (
                <span
                  key={i}
                  className={cn(
                    'w-1 flex-1 rounded-full transition-colors',
                    i < 10 ? 'bg-[#181614]' : 'bg-[#DDD5C5]',
                    playing && 'eq-bar'
                  )}
                  style={{
                    height: `${Math.round(h * 100)}%`,
                    animationDelay: `${(i * 0.07).toFixed(2)}s`,
                    animationPlayState: playing ? 'running' : 'paused',
                  }}
                />
              ))}
            </div>
          </div>
        </motion.div>

        {/* Subtle Floating Sticker Accent (top-right of studio frame) */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9, rotate: 5 }}
          animate={{ opacity: 1, scale: 1, y: [0, -4, 0], rotate: 5 }}
          transition={{
            opacity: { duration: 0.4, delay: 0.25 },
            scale: { duration: 0.4, delay: 0.25 },
            y: { duration: 5.5, repeat: Infinity, ease: 'easeInOut' },
          }}
          className="absolute -right-1 top-0 z-30 rounded-full border border-[#BBE0D3] bg-[#E7F4EF] px-3 py-1 text-[11px] font-bold text-[#1D6A54] shadow-[0_8px_20px_-10px_rgba(29,106,84,0.45)]"
        >
          13 Indian styles
        </motion.div>
      </div>
    </>
  );
}
