'use client';

import {
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Download,
  Headphones,
  Loader2,
  Pause,
  Play,
  Volume2,
} from 'lucide-react';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { LanguageSelector } from './LanguageSelector';
import type { NotePodcastRecord } from '@/lib/db/types';
import { getLanguageConfig, type LangStyleKey } from '@/lib/languages';
import { cn, formatDuration } from '@/lib/utils';

type DurationMins = 5 | 10 | 15;

const DURATIONS: Array<{ mins: DurationMins; label: string }> = [
  { mins: 5, label: '5 min' },
  { mins: 10, label: '10 min' },
  { mins: 15, label: '15 min' },
];

export function SoloPodcastPlayer({
  noteId,
  defaultLangStyle,
  existingPodcasts,
  onPodcastCreated,
}: {
  noteId: string;
  defaultLangStyle: LangStyleKey;
  existingPodcasts: NotePodcastRecord[];
  onPodcastCreated: (podcast: NotePodcastRecord) => void;
}) {
  const [podcastLang, setPodcastLang] = useState<LangStyleKey>(defaultLangStyle);
  const [durationMinutes, setDurationMinutes] = useState<DurationMins>(5);

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showTranscript, setShowTranscript] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState<1 | 1.25 | 1.5 | 2>(1);

  const modeKey = `${durationMinutes}m`;
  const activePodcast = existingPodcasts.find(
    (p) =>
      p.langStyle === podcastLang &&
      (p.durationMinutes === durationMinutes || p.durationMode === modeKey)
  );
  const langCfg = getLanguageConfig(podcastLang);
  const podcastKey = `${activePodcast?.id ?? 'none'}:${podcastLang}:${durationMinutes}`;

  function handleSelectionChange(nextDuration?: DurationMins, nextLang?: LangStyleKey) {
    // Pause any currently playing episode cleanly when switching language or duration
    if (audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
    }
    if (nextDuration !== undefined) setDurationMinutes(nextDuration);
    if (nextLang !== undefined) setPodcastLang(nextLang);
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setError(null);
  }

  async function handleGenerateSingleClick() {
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch('/api/podcast', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          noteId,
          langStyle: podcastLang,
          durationMinutes,
        }),
      });
      const data = (await res.json()) as { podcast?: NotePodcastRecord; error?: string };
      if (!res.ok || !data.podcast) {
        throw new Error(data.error || 'Could not generate podcast.');
      }
      onPodcastCreated(data.podcast);
      setTimeout(() => {
        audioRef.current?.play().catch(() => undefined);
      }, 150);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Audio generation failed.');
    } finally {
      setGenerating(false);
    }
  }

  function togglePlay() {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) void el.play();
    else el.pause();
  }

  function cycleSpeed() {
    const next: 1 | 1.25 | 1.5 | 2 =
      speed === 1 ? 1.25 : speed === 1.25 ? 1.5 : speed === 1.5 ? 2 : 1;
    setSpeed(next);
    if (audioRef.current) audioRef.current.playbackRate = next;
  }

  return (
    <section className="editorial-card rounded-2xl p-5 sm:p-6">
      {/* Header Row: Independent Language + 5/10/15 min Pills */}
      <div className="flex flex-col gap-3.5 border-b border-[#ECE6DA] pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDF4DF] text-[#9A6310] border border-[#EAD4A2]">
            <Headphones className="h-4.5 w-4.5" />
          </span>
          <div>
            <h3 className="font-display text-[15.5px] font-bold text-[#181614]">
              Audio episode
            </h3>
            <p className="text-[12.5px] text-[#787166]">
              Listen to this lesson in {langCfg.nativeLabel}. Saved automatically to your library.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <LanguageSelector
            value={podcastLang}
            onChange={(l) => handleSelectionChange(undefined, l)}
            compact
          />

          <div className="inline-flex rounded-full border border-[#DDD5C5] bg-[#F8F6F1] p-0.5 text-[12px]">
            {DURATIONS.map((d) => (
              <button
                key={d.mins}
                type="button"
                onClick={() => handleSelectionChange(d.mins, undefined)}
                className={cn(
                  'rounded-full px-3 py-1 font-semibold transition-colors whitespace-nowrap cursor-pointer',
                  durationMinutes === d.mins
                    ? 'bg-[#181614] text-[#FAF8F4]'
                    : 'text-[#524D45] hover:text-[#181614]'
                )}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Player OR Single-Click Generate */}
      {activePodcast ? (
        <div className="mt-4 space-y-3">
          <audio
            key={podcastKey}
            ref={audioRef}
            src={activePodcast.audioUrl}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onEnded={() => setPlaying(false)}
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            onLoadedMetadata={(e) => {
              setDuration(e.currentTarget.duration || activePodcast.durationSeconds);
              e.currentTarget.playbackRate = speed;
            }}
            preload="metadata"
          />

          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E5DFD2] bg-[#F8F6F1] px-4 py-3">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? 'Pause podcast' : 'Play podcast'}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#181614] text-[#FAF8F4] transition-colors hover:bg-[#2E2B27] cursor-pointer"
            >
              {playing ? (
                <Pause className="h-4 w-4 fill-current" />
              ) : (
                <Play className="h-4 w-4 fill-current ml-0.5" />
              )}
            </button>

            <div className="min-w-[180px] flex-1">
              <input
                type="range"
                min={0}
                max={duration || activePodcast.durationSeconds || 1}
                step={0.5}
                value={currentTime}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setCurrentTime(next);
                  if (audioRef.current) audioRef.current.currentTime = next;
                }}
                aria-label="Seek audio position"
                className="h-1.5 w-full cursor-pointer accent-[#181614]"
              />
              <div className="mt-1 flex items-center justify-between font-mono text-[10.5px] text-[#787166]">
                <span>{formatDuration(currentTime)}</span>
                <span className="inline-flex items-center gap-1 text-[#1D6A54] font-medium">
                  <Volume2 className="h-3 w-3" />
                  Saved in Audio library
                </span>
                <span>{formatDuration(duration || activePodcast.durationSeconds)}</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={cycleSpeed}
                className="rounded-lg border border-[#D8D0C0] bg-white px-2.5 py-1.5 font-mono text-[11px] font-semibold text-[#181614] hover:bg-[#F1EDE4] cursor-pointer"
              >
                {speed}x
              </button>
              <a
                href={activePodcast.audioUrl}
                download={`selfbuilt-${langCfg.key}-${durationMinutes}m.${activePodcast.codec || 'mp3'}`}
                aria-label="Download episode"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#D8D0C0] bg-white text-[#4B463F] hover:bg-[#F1EDE4]"
              >
                <Download className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowTranscript((v) => !v)}
            className="inline-flex items-center gap-1 text-[12px] font-medium text-[#524D45] hover:text-[#181614] cursor-pointer"
          >
            {showTranscript ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
            {showTranscript ? 'Hide transcript' : 'Read transcript'}
          </button>

          {showTranscript && (
            <div className="max-h-60 overflow-y-auto rounded-xl border border-[#E5DFD2] bg-[#F8F6F1] p-4 text-[13.5px] leading-[1.75] text-[#4B463F] whitespace-pre-wrap">
              {activePodcast.scriptText}
            </div>
          )}
        </div>
      ) : (
        <div className="mt-4 flex flex-col gap-3 rounded-xl border border-dashed border-[#D3CAB9] bg-[#F8F6F1] p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[13px] text-[#524D45]">
            Generate a natural {durationMinutes}-minute audio episode in{' '}
            <strong className="text-[#181614]">{langCfg.nativeLabel}</strong> from this lesson.
          </p>
          <button
            type="button"
            onClick={() => void handleGenerateSingleClick()}
            disabled={generating}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-full bg-[#181614] px-5 text-[13px] font-semibold text-[#FAF8F4] transition-colors hover:bg-[#2E2B27] disabled:opacity-60 cursor-pointer"
          >
            {generating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#E5B24C]" />
                Generating audio...
              </>
            ) : (
              <>
                <Play className="h-3 w-3 fill-current text-[#E5B24C]" />
                Generate podcast
              </>
            )}
          </button>
        </div>
      )}

      {/* Saved Episodes Strip for This Lesson + Quick Link to Full Audio Library */}
      {existingPodcasts.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#ECE6DA] pt-3 text-[12px]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[#787166]">Saved on this lesson:</span>
            {existingPodcasts.map((ep) => {
              const epLang = getLanguageConfig(ep.langStyle);
              const epMins = (ep.durationMinutes ?? (ep.durationMode === '15m' ? 15 : ep.durationMode === '10m' ? 10 : 5)) as DurationMins;
              const isCurrent = activePodcast?.id === ep.id;
              return (
                <button
                  key={ep.id}
                  type="button"
                  onClick={() => handleSelectionChange(epMins, ep.langStyle)}
                  className={cn(
                    'rounded-full border px-2.5 py-0.5 font-medium transition-colors cursor-pointer',
                    isCurrent
                      ? 'border-[#181614] bg-[#181614] text-[#FAF8F4]'
                      : 'border-[#DDD5C5] bg-white text-[#4B463F] hover:border-[#181614]/40'
                  )}
                >
                  {epLang.shortLabel} · {ep.durationMinutes ? `${ep.durationMinutes}m` : ep.durationMode}
                </button>
              );
            })}
          </div>
          <Link
            href="/library"
            className="inline-flex items-center gap-1 font-semibold text-[#181614] hover:text-[#B87914]"
          >
            All episodes
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      {error && (
        <p className="mt-3 rounded-xl border border-[#EABAB5] bg-[#FCECEB] px-3.5 py-2.5 text-[12.5px] text-[#9A2D23]">
          {error}
        </p>
      )}
    </section>
  );
}
