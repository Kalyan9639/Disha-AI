'use client';

import { Loader2, Mic, Square } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { LangStyleKey } from '@/lib/languages';
import { cn } from '@/lib/utils';
import { convertAudioBlobToWav } from '@/lib/wav-client';

const MAX_RECORD_SECONDS = 28;

export function VoiceRecorderButton({
  languageKey = 'en-IN',
  onTranscript,
  onError,
  size = 'md',
  label,
  disabled = false,
}: {
  languageKey?: LangStyleKey | 'auto';
  onTranscript: (transcript: string) => void;
  onError?: (message: string) => void;
  size?: 'sm' | 'md';
  label?: string;
  disabled?: boolean;
}) {
  const [status, setStatus] = useState<'idle' | 'recording' | 'transcribing'>('idle');
  const [secondsLeft, setSecondsLeft] = useState(MAX_RECORD_SECONDS);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  function stopTracks() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }

  function clearTimer() {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }

  async function uploadAndTranscribe(rawBlob: Blob) {
    setStatus('transcribing');
    try {
      const wavBlob = await convertAudioBlobToWav(rawBlob);
      const form = new FormData();
      form.append('file', wavBlob, 'voice.wav');
      form.append('languageCode', languageKey);

      const res = await fetch('/api/stt', { method: 'POST', body: form });
      const data = (await res.json()) as { transcript?: string; error?: string };
      if (!res.ok || !data.transcript) {
        throw new Error(data.error || 'Could not transcribe audio.');
      }
      onTranscript(data.transcript);
    } catch (err: unknown) {
      onError?.(err instanceof Error ? err.message : 'Voice transcription failed.');
    } finally {
      setStatus('idle');
      setSecondsLeft(MAX_RECORD_SECONDS);
    }
  }

  async function startRecording() {
    if (disabled || status !== 'idle') return;
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      onError?.('Microphone is not available in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : '';

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      recorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        clearTimer();
        stopTracks();
        const type = recorder.mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type });
        if (blob.size < 400) {
          setStatus('idle');
          setSecondsLeft(MAX_RECORD_SECONDS);
          onError?.('Recording was too short. Speak for at least 2 seconds.');
          return;
        }
        void uploadAndTranscribe(blob);
      };

      recorder.start();
      setStatus('recording');
      setSecondsLeft(MAX_RECORD_SECONDS);

      let elapsed = 0;
      timerRef.current = setInterval(() => {
        elapsed += 1;
        const left = MAX_RECORD_SECONDS - elapsed;
        setSecondsLeft(Math.max(0, left));
        if (left <= 0) {
          recorder.stop();
        }
      }, 1000);
    } catch {
      stopTracks();
      onError?.('Microphone permission denied. Allow mic access or type instead.');
      setStatus('idle');
    }
  }

  function stopRecording() {
    clearTimer();
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      recorderRef.current.stop();
    }
  }

  const isSmall = size === 'sm';

  return (
    <button
      type="button"
      disabled={disabled || status === 'transcribing'}
      onClick={status === 'recording' ? stopRecording : startRecording}
      className={cn(
        'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full border font-medium transition-all whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
        isSmall ? 'h-9 px-3 text-xs sm:h-8' : 'h-10 px-4 text-[13px] sm:h-9.5',
        status === 'recording'
          ? 'border-[#C95632] bg-[#FBEDE7] text-[#B34320]'
          : 'border-[#D8D0C0] bg-[#FFFFFF] text-[#181614] hover:border-[#1E4D3B]/50 hover:bg-[#EFEAE0]'
      )}
      title={status === 'recording' ? 'Stop recording' : 'Speak in any Indian language or English'}
    >
      {status === 'transcribing' ? (
        <>
          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1E4D3B]" />
          <span>Listening...</span>
        </>
      ) : status === 'recording' ? (
        <>
          <Square className="h-3 w-3 fill-[#C95632] text-[#C95632] animate-pulse" />
          <span className="font-mono tabular-nums">{secondsLeft}s</span>
        </>
      ) : (
        <>
          <Mic className="h-3.5 w-3.5 text-[#1E4D3B]" />
          {label ? <span>{label}</span> : null}
        </>
      )}
    </button>
  );
}
