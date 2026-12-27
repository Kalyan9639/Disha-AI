'use client';

import { Download, Headphones, Pause, Play, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { cn, formatDuration } from '@/lib/utils';

export type PlaybackSpeed = 1 | 1.25 | 1.5 | 2;

export interface ActiveAudioTrack {
  id: string;
  audioUrl: string;
  title: string;
  subtitle?: string;
  lessonHref?: string;
  downloadName?: string;
  durationSeconds?: number;
}

interface AudioPlayerContextValue {
  track: ActiveAudioTrack | null;
  playing: boolean;
  currentTime: number;
  duration: number;
  speed: PlaybackSpeed;
  playTrack: (next: ActiveAudioTrack) => void;
  togglePlay: () => void;
  seek: (seconds: number) => void;
  cycleSpeed: () => void;
  closePlayer: () => void;
}

const AudioPlayerContext = createContext<AudioPlayerContextValue | null>(null);

export function useAudioPlayer() {
  const ctx = useContext(AudioPlayerContext);
  if (!ctx) {
    throw new Error('useAudioPlayer must be used within AudioPlayerProvider');
  }
  return ctx;
}

export function AudioPlayerProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [track, setTrack] = useState<ActiveAudioTrack | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState<PlaybackSpeed>(1);

  const speedRef = useRef<PlaybackSpeed>(1);
  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  // Add subtle bottom clearance on the document only while the mini-player is open
  useEffect(() => {
    const prevPadding = document.body.style.paddingBottom;
    if (track) {
      document.body.style.paddingBottom = 'calc(84px + env(safe-area-inset-bottom, 0px))';
    } else {
      document.body.style.paddingBottom = '';
    }
    return () => {
      document.body.style.paddingBottom = prevPadding;
    };
  }, [track]);

  // Populate native mobile lock-screen controls when supported
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    if (!track) {
      navigator.mediaSession.metadata = null;
      return;
    }
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.subtitle ? `SelfBuilt · ${track.subtitle}` : 'SelfBuilt Audio',
      });
    } catch {
      // ignore unsupported environments
    }
  }, [track]);

  const togglePlay = useCallback(() => {
    const el = audioRef.current;
    if (!el || !track) return;
    if (el.paused) {
      el.playbackRate = speedRef.current;
      void el.play().catch(() => undefined);
    } else {
      el.pause();
    }
  }, [track]);

  const playTrack = useCallback(
    (next: ActiveAudioTrack) => {
      const el = audioRef.current;
      if (track?.id === next.id) {
        if (el) {
          if (el.paused) {
            el.playbackRate = speedRef.current;
            void el.play().catch(() => undefined);
          } else {
            el.pause();
          }
        }
        return;
      }

      setTrack(next);
      setCurrentTime(0);
      setDuration(next.durationSeconds ?? 0);

      if (el) {
        el.src = next.audioUrl;
        el.currentTime = 0;
        el.playbackRate = speedRef.current;
        void el.play().catch(() => undefined);
      }
    },
    [track]
  );

  const seek = useCallback((seconds: number) => {
    const el = audioRef.current;
    const clamped = Math.max(0, seconds);
    setCurrentTime(clamped);
    if (el) el.currentTime = clamped;
  }, []);

  const cycleSpeed = useCallback(() => {
    setSpeed((prev) => {
      const next: PlaybackSpeed =
        prev === 1 ? 1.25 : prev === 1.25 ? 1.5 : prev === 1.5 ? 2 : 1;
      if (audioRef.current) audioRef.current.playbackRate = next;
      return next;
    });
  }, []);

  const closePlayer = useCallback(() => {
    const el = audioRef.current;
    if (el) {
      el.pause();
      el.removeAttribute('src');
      el.load();
    }
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setTrack(null);
  }, []);

  // Wire MediaSession play/pause handlers
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.setActionHandler('play', () => {
        audioRef.current?.play().catch(() => undefined);
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        audioRef.current?.pause();
      });
    } catch {
      // ignore
    }
  }, []);

  const totalDuration = duration || track?.durationSeconds || 0;
  const progressPct =
    totalDuration > 0 ? Math.min(100, (currentTime / totalDuration) * 100) : 0;

  const isWorkspaceRoute =
    pathname?.startsWith('/dashboard') ||
    pathname?.startsWith('/library') ||
    pathname?.startsWith('/journey');

  return (
    <AudioPlayerContext.Provider
      value={{
        track,
        playing,
        currentTime,
        duration: totalDuration,
        speed,
        playTrack,
        togglePlay,
        seek,
        cycleSpeed,
        closePlayer,
      }}
    >
      {/* Single persistent audio element — survives all Next.js App Router navigations */}
      <audio
        ref={audioRef}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          setDuration(e.currentTarget.duration || 0);
          e.currentTarget.playbackRate = speedRef.current;
        }}
      />

      {children}

      {/* Persistent WhatsApp-style Floating Bottom Mini-Player */}
      <AnimatePresence>
        {track && (
          <motion.aside
            key="persistent-audio-bar"
            initial={{ y: 96, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 96, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 36 }}
            aria-label="Now playing audio episode"
            className={cn(
              'fixed inset-x-0 bottom-0 z-50 px-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] sm:px-4 sm:pb-3.5 pointer-events-none',
              isWorkspaceRoute && 'lg:left-[252px]'
            )}
          >
            <div className="pointer-events-auto relative mx-auto max-w-3xl overflow-hidden rounded-2xl border border-[#2F2B26] bg-[#181614]/96 text-[#FAF8F4] shadow-[0_18px_44px_-12px_rgba(24,22,20,0.48)] backdrop-blur-md">
              {/* Interactive Top Scrubber Bar */}
              <div className="relative h-1.5 w-full bg-[#332F2A]">
                <div
                  className="h-full bg-[#E5B24C] transition-[width] duration-150"
                  style={{ width: `${progressPct}%` }}
                />
                <input
                  type="range"
                  min={0}
                  max={totalDuration || 1}
                  step={0.5}
                  value={currentTime}
                  onChange={(e) => seek(Number(e.target.value))}
                  aria-label="Seek playing audio"
                  className="absolute inset-0 -top-1.5 h-4 w-full cursor-pointer opacity-0"
                />
              </div>

              <div className="flex items-center gap-2.5 px-3 py-2.5 sm:gap-3 sm:px-4">
                {/* Play / Pause */}
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={playing ? 'Pause episode' : 'Play episode'}
                  className="flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-full bg-[#E5B24C] text-[#181614] transition-transform active:scale-95 hover:bg-[#EFC165] cursor-pointer"
                >
                  {playing ? (
                    <Pause className="h-4 w-4 fill-current" />
                  ) : (
                    <Play className="h-4 w-4 fill-current ml-0.5" />
                  )}
                </button>

                {/* Track Info — links back to the source lesson */}
                <div className="min-w-0 flex-1">
                  {track.lessonHref ? (
                    <Link
                      href={track.lessonHref}
                      className="block truncate font-display text-[13px] font-bold leading-tight text-[#FAF8F4] hover:text-[#E5B24C] sm:text-[13.5px]"
                    >
                      {track.title}
                    </Link>
                  ) : (
                    <p className="truncate font-display text-[13px] font-bold leading-tight text-[#FAF8F4] sm:text-[13.5px]">
                      {track.title}
                    </p>
                  )}
                  <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#C5BCB0]">
                    <span className="font-mono tabular-nums text-[#E5B24C]">
                      {formatDuration(currentTime)}
                    </span>
                    <span className="text-[#6F685F]">/</span>
                    <span className="font-mono tabular-nums">
                      {formatDuration(totalDuration)}
                    </span>
                    {track.subtitle && (
                      <>
                        <span className="text-[#6F685F]">·</span>
                        <span className="inline-flex min-w-0 items-center gap-1 truncate">
                          <Headphones className="h-2.5 w-2.5 shrink-0 text-[#B9DFCD]" />
                          <span className="truncate">{track.subtitle}</span>
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {/* Controls: Speed, Download (sm+), Close */}
                <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
                  <button
                    type="button"
                    onClick={cycleSpeed}
                    aria-label={`Playback speed ${speed}x`}
                    className="rounded-lg border border-[#3B3630] bg-[#26221F] px-2 py-1 font-mono text-[11px] font-semibold text-[#FAF8F4] hover:bg-[#332F2A] cursor-pointer"
                  >
                    {speed}x
                  </button>

                  {track.downloadName && (
                    <a
                      href={track.audioUrl}
                      download={track.downloadName}
                      aria-label="Download episode"
                      className="hidden h-8 w-8 items-center justify-center rounded-lg border border-[#3B3630] bg-[#26221F] text-[#D8D0C0] hover:bg-[#332F2A] sm:flex"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={closePlayer}
                    aria-label="Close audio player"
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[#C5BCB0] transition-colors hover:bg-[#332F2A] hover:text-[#FAF8F4] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </AudioPlayerContext.Provider>
  );
}
