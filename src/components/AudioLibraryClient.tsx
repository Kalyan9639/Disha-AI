'use client';

import {
  ArrowRight,
  Download,
  Headphones,
  Loader2,
  Pause,
  Play,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AppShell } from './AppShell';
import { useAudioPlayer } from './AudioPlayerContext';
import { EditorialCard } from './ui/motion-primitives';
import type { NotePodcastRecord } from '@/lib/db/types';
import { getLanguageConfig } from '@/lib/languages';
import { cn, formatDuration } from '@/lib/utils';

interface LibraryItem {
  podcast: NotePodcastRecord;
  noteHeadline: string;
  skillSlug: string;
  pathTitle: string;
  journeyId: string;
  goalText: string;
}

export function AudioLibraryClient() {
  const player = useAudioPlayer();
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [langFilter, setLangFilter] = useState<string>('all');

  useEffect(() => {
    let active = true;
    fetch('/api/library')
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d: { items?: LibraryItem[] }) => {
        if (active) setItems(d.items ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const uniqueLangs = Array.from(new Set(items.map((i) => i.podcast.langStyle)));
  const filtered =
    langFilter === 'all'
      ? items
      : items.filter((i) => i.podcast.langStyle === langFilter);

  function toggleEpisode(item: LibraryItem) {
    const langCfg = getLanguageConfig(item.podcast.langStyle);
    player.playTrack({
      id: item.podcast.id,
      audioUrl: item.podcast.audioUrl,
      title: item.noteHeadline,
      subtitle: `${langCfg.nativeLabel} · ${item.pathTitle}`,
      lessonHref: `/journey/${item.journeyId}/lesson/${item.skillSlug}`,
      downloadName: `selfbuilt-${langCfg.key}.${item.podcast.codec || 'mp3'}`,
      durationSeconds: item.podcast.durationSeconds,
    });
  }

  async function handleDelete(podcastId: string) {
    if (player.track?.id === podcastId) {
      player.closePlayer();
    }
    const res = await fetch(`/api/library?id=${encodeURIComponent(podcastId)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setItems((prev) => prev.filter((i) => i.podcast.id !== podcastId));
    }
  }

  return (
    <AppShell>

      <div className="mx-auto max-w-5xl px-4 py-7 sm:px-8 sm:py-12">
        <div className="flex flex-col gap-4 border-b border-[#E5DFD2] pb-6 sm:flex-row sm:items-end sm:justify-between sm:pb-7">
          <div>
            <span className="inline-flex items-center rounded-full border border-[#EAD4A2] bg-[#FDF4DF] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#8A5A0A]">
              Audio library
            </span>
            <h1 className="mt-2 font-display text-[1.75rem] font-extrabold tracking-tight text-[#181614] sm:text-3xl">
              Your saved episodes
            </h1>
            <p className="mt-1.5 text-[14px] text-[#524D45] sm:text-[14.5px]">
              Every audio episode you generate across lessons and languages stays here for instant replay.
            </p>
          </div>

          {uniqueLangs.length > 1 && (
            <div className="no-scrollbar -mx-4 flex items-center gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
              <button
                type="button"
                onClick={() => setLangFilter('all')}
                className={cn(
                  'shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-[12px] font-semibold sm:py-1 cursor-pointer',
                  langFilter === 'all'
                    ? 'border-[#181614] bg-[#181614] text-[#FAF8F4]'
                    : 'border-[#DDD5C5] bg-white text-[#524D45]'
                )}
              >
                All ({items.length})
              </button>
              {uniqueLangs.map((code) => {
                const cfg = getLanguageConfig(code);
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setLangFilter(code)}
                    className={cn(
                      'shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-[12px] font-semibold sm:py-1 cursor-pointer',
                      langFilter === code
                        ? 'border-[#181614] bg-[#181614] text-[#FAF8F4]'
                        : 'border-[#DDD5C5] bg-white text-[#524D45]'
                    )}
                  >
                    {cfg.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-6 w-6 animate-spin text-[#B87914]" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-10 flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D3CAB9] bg-white px-6 py-16 text-center">
            <Headphones className="h-9 w-9 text-[#B87914]" />
            <h2 className="mt-4 font-display text-lg font-bold text-[#181614]">
              No audio episodes yet
            </h2>
            <p className="mt-1.5 max-w-md text-[14px] text-[#524D45]">
              Open any lesson inside your roadmap and click Generate podcast. Every episode is stored here automatically.
            </p>
            <Link
              href="/dashboard"
              className="mt-6 inline-flex h-10 items-center gap-2 rounded-full bg-[#181614] px-5 text-[13.5px] font-semibold text-[#FAF8F4] hover:bg-[#2E2B27]"
            >
              Go to my journeys
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="mt-8 space-y-3">
            {filtered.map((item) => {
              const langCfg = getLanguageConfig(item.podcast.langStyle);
              const isPlaying = player.track?.id === item.podcast.id && player.playing;
              return (
                <EditorialCard
                  key={item.podcast.id}
                  className="flex flex-col gap-3.5 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-5"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => toggleEpisode(item)}
                      aria-label={isPlaying ? 'Pause episode' : 'Play episode'}
                      className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#181614] text-[#FAF8F4] transition-colors hover:bg-[#2E2B27] cursor-pointer"
                    >
                      {isPlaying ? (
                        <Pause className="h-4 w-4 fill-current" />
                      ) : (
                        <Play className="h-4 w-4 fill-current ml-0.5 text-[#E5B24C]" />
                      )}
                    </button>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[11.5px] font-semibold">
                        <span className="rounded-full border border-[#EAD4A2] bg-[#FDF4DF] px-2.5 py-0.5 text-[#8A5A0A]">
                          {langCfg.nativeLabel}
                        </span>
                        <span className="font-mono text-[#787166]">
                          {formatDuration(item.podcast.durationSeconds)}
                        </span>
                        <span className="text-[#9A9184]">·</span>
                        <span className="truncate text-[#524D45]">{item.pathTitle}</span>
                      </div>
                      <h2 className="mt-1.5 font-display text-[16.5px] font-bold text-[#181614]">
                        {item.noteHeadline}
                      </h2>
                      <p className="mt-0.5 text-[12px] text-[#787166]">
                        Saved {new Date(item.podcast.createdAt).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                  </div>

                  <div className="flex w-full items-center gap-2 border-t border-[#EFEAE0] pt-3 sm:w-auto sm:shrink-0 sm:self-center sm:border-0 sm:pt-0">
                    <Link
                      href={`/journey/${item.journeyId}/lesson/${item.skillSlug}`}
                      className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-full border border-[#DDD5C5] bg-[#F8F6F1] px-3.5 text-[12px] font-semibold text-[#181614] hover:bg-[#EFEAE0] sm:h-8.5 sm:flex-initial"
                    >
                      Open lesson
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                    <a
                      href={item.podcast.audioUrl}
                      download={`selfbuilt-${langCfg.key}.${item.podcast.codec || 'mp3'}`}
                      aria-label="Download episode"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#DDD5C5] bg-white text-[#524D45] hover:bg-[#F1EDE4] sm:h-8.5 sm:w-8.5"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => void handleDelete(item.podcast.id)}
                      aria-label="Delete episode"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#DDD5C5] bg-white text-[#787166] hover:border-[#EABAB5] hover:bg-[#FCECEB] hover:text-[#9A2D23] sm:h-8.5 sm:w-8.5 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </EditorialCard>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
