'use client';

import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Loader2,
  MessageCircle,
  Send,
  Sparkles,
  User,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { VoiceRecorderButton } from './VoiceRecorderButton';
import type { AssessmentCommentRecord, SkillNoteRecord } from '@/lib/db/types';
import type { LangStyleKey } from '@/lib/languages';
import { cn } from '@/lib/utils';

export function AssessmentThread({
  note,
  translatedTitle,
  translatedPrompt,
  langStyle,
  comments,
  onCommentsAdded,
  onCompletionChange,
}: {
  note: SkillNoteRecord;
  translatedTitle?: string;
  translatedPrompt?: string;
  langStyle: LangStyleKey;
  comments: AssessmentCommentRecord[];
  onCommentsAdded: (added: AssessmentCommentRecord[]) => void;
  onCompletionChange: (patch: { completed: boolean; selfCheckState?: number[]; xpAwarded?: number }) => void;
}) {
  const assessment = note.assessment;
  const [composerText, setComposerText] = useState('');
  const [composerMode, setComposerMode] = useState<'question' | 'submission'>(
    assessment?.mode === 'ai_evaluated' ? 'submission' : 'question'
  );
  const [inputMode, setInputMode] = useState<'text' | 'code' | 'audio_transcript'>('text');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showIdeal, setShowIdeal] = useState(assessment?.mode === 'self_assessed');
  const [checked, setChecked] = useState<number[]>(note.selfCheckState ?? []);
  const [savingChecks, setSavingChecks] = useState(false);

  async function handlePost() {
    const trimmed = composerText.trim();
    if (trimmed.length < 2) return;

    setSubmitting(true);
    setError(null);
    try {
      if (composerMode === 'submission' && assessment) {
        const res = await fetch('/api/assess/evaluate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            noteId: note.id,
            inputMode,
            content: trimmed,
          }),
        });
        const data = (await res.json()) as {
          error?: string;
          userComment?: AssessmentCommentRecord;
          aiEvalComment?: AssessmentCommentRecord;
          completed?: boolean;
          xpAwarded?: number;
        };
        if (!res.ok) throw new Error(data.error || 'Evaluation failed.');
        const batch = [data.userComment, data.aiEvalComment].filter(
          (x): x is AssessmentCommentRecord => Boolean(x)
        );
        onCommentsAdded(batch);
        if (data.completed) {
          onCompletionChange({ completed: true, xpAwarded: data.xpAwarded });
        }
      } else {
        const res = await fetch('/api/assess/comments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            noteId: note.id,
            body: trimmed,
            inputMode,
          }),
        });
        const data = (await res.json()) as {
          error?: string;
          userComment?: AssessmentCommentRecord;
          aiReply?: AssessmentCommentRecord;
        };
        if (!res.ok) throw new Error(data.error || 'Could not post comment.');
        const batch = [data.userComment, data.aiReply].filter(
          (x): x is AssessmentCommentRecord => Boolean(x)
        );
        onCommentsAdded(batch);
      }
      setComposerText('');
      setInputMode('text');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  }

  async function toggleSelfCheck(index: number) {
    const next = checked.includes(index)
      ? checked.filter((i) => i !== index)
      : [...checked, index];
    setChecked(next);
    setSavingChecks(true);
    try {
      const res = await fetch('/api/assess/self-check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ noteId: note.id, checkedIndices: next }),
      });
      const data = (await res.json()) as {
        completed?: boolean;
        selfCheckState?: number[];
        xpAwarded?: number;
      };
      if (res.ok) {
        onCompletionChange({
          completed: Boolean(data.completed),
          selfCheckState: data.selfCheckState ?? next,
          xpAwarded: data.xpAwarded,
        });
      }
    } finally {
      setSavingChecks(false);
    }
  }

  return (
    <section className="editorial-card overflow-hidden rounded-2xl">
      {/* Main Post Header */}
      <div className="border-b border-[#ECE6DA] p-4 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#181614] text-[#FAF8F4]">
            {assessment ? <Sparkles className="h-4.5 w-4.5 text-[#E5B24C]" /> : <MessageCircle className="h-4.5 w-4.5 text-[#E5B24C]" />}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-[14px] text-[#181614]">SelfBuilt Mentor</span>
              <span className="text-[12px] text-[#787166]">
                {assessment
                  ? assessment.mode === 'ai_evaluated'
                    ? '· Practical challenge (direct review)'
                    : '· Real-world challenge (benchmark self-check)'
                  : '· Open Q&A thread'}
              </span>
              {note.completed && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F1EB] px-2.5 py-0.5 text-[11px] font-semibold text-[#1E4D3B]">
                  <CheckCircle2 className="h-3 w-3" />
                  Completed
                </span>
              )}
            </div>

            {assessment ? (
              <>
                <h3 className="mt-2 font-display text-[17.5px] font-bold text-[#181614]">
                  {translatedTitle ?? assessment.title}
                </h3>
                <p className="mt-1.5 text-[14.5px] leading-[1.65] text-[#4B463F]">
                  {translatedPrompt ?? assessment.prompt}
                </p>
                <p className="mt-2.5 text-[12.5px] text-[#787166]">
                  <strong className="text-[#4B463F]">What to produce:</strong>{' '}
                  {assessment.deliverableHint}
                </p>

                {/* Benchmark Toggle */}
                <button
                  type="button"
                  onClick={() => setShowIdeal((v) => !v)}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-[#D8D0C0] bg-[#F7F4ED] px-3.5 py-1.5 text-[12px] font-semibold text-[#181614] hover:bg-[#EFEAE0] cursor-pointer"
                >
                  {showIdeal ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                  {showIdeal ? 'Hide 10/10 example & checklist' : 'See 10/10 example & checklist'}
                </button>

                {showIdeal && (
                  <div className="mt-4 space-y-4 rounded-xl border border-[#E4DDD0] bg-[#F7F4ED] p-4">
                    <div>
                      <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#1E4D3B]">
                        10/10 benchmark output
                      </span>
                      <p className="mt-1.5 whitespace-pre-wrap text-[13.5px] leading-relaxed text-[#181614]">
                        {assessment.idealOutput}
                      </p>
                    </div>

                    {assessment.redFlags.length > 0 && (
                      <div>
                        <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#B34320]">
                          Common red flags to avoid
                        </span>
                        <ul className="mt-1.5 space-y-1 text-[13px] text-[#4B463F]">
                          {assessment.redFlags.map((flag, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B87914]" />
                              <span>{flag}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {assessment.selfChecklist.length > 0 && (
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#181614]">
                            Self-check ({checked.length}/{assessment.selfChecklist.length})
                          </span>
                          {savingChecks && (
                            <span className="text-[11px] text-[#787166]">Saving...</span>
                          )}
                        </div>
                        <div className="mt-2 space-y-2">
                          {assessment.selfChecklist.map((item, idx) => {
                            const isChecked = checked.includes(idx);
                            return (
                              <label
                                key={idx}
                                className={cn(
                                  'flex items-start gap-2.5 rounded-lg border px-3 py-2 text-[13px] cursor-pointer transition-colors',
                                  isChecked
                                    ? 'border-[#BBD6C6] bg-[#E6F1EB] text-[#1E4D3B]'
                                    : 'border-[#E4DDD0] bg-white text-[#4B463F] hover:border-[#CFC5B3]'
                                )}
                              >
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => void toggleSelfCheck(idx)}
                                  className="mt-0.5 h-4 w-4 accent-[#1E4D3B]"
                                />
                                <span>{item}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </>
            ) : (
              <p className="mt-1.5 text-[14px] text-[#524D45]">
                Stuck on any manual step or script above? Ask a doubt below in text or voice.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Comments Thread */}
      <div className="divide-y divide-[#ECE6DA] bg-[#FCFBF8]">
        {comments.length === 0 ? (
          <p className="px-6 py-5 text-[13px] text-[#787166]">
            No replies yet. Post your attempt or ask a question below.
          </p>
        ) : (
          comments.map((c) => {
            const isMentor = c.authorRole === 'ai_mentor';
            return (
              <div key={c.id} className="flex items-start gap-3 px-5 py-4 sm:px-6">
                <span
                  className={cn(
                    'flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                    isMentor ? 'bg-[#181614] text-[#FAF8F4]' : 'bg-[#EFEAE0] text-[#181614]'
                  )}
                >
                  {isMentor ? <Sparkles className="h-3.5 w-3.5" /> : <User className="h-3.5 w-3.5" />}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[12px]">
                    <span className="font-semibold text-[#181614]">
                      {isMentor ? 'SelfBuilt Mentor' : 'You'}
                    </span>
                    <span className="text-[#787166]">
                      · {c.commentKind === 'submission' ? 'Attempt' : c.commentKind === 'evaluation' ? 'Review' : c.commentKind === 'question' ? 'Doubt' : 'Reply'}
                    </span>
                  </div>

                  {c.rubric && (
                    <div className="mt-2 rounded-xl border border-[#E4DDD0] bg-white p-3.5 space-y-2">
                      <div className="flex items-center justify-between">
                        <span
                          className={cn(
                            'inline-flex items-center gap-1.5 text-[12.5px] font-bold',
                            c.rubric.overallPassed ? 'text-[#1E4D3B]' : 'text-[#B34320]'
                          )}
                        >
                          {c.rubric.overallPassed ? (
                            <CheckCircle2 className="h-4 w-4" />
                          ) : (
                            <XCircle className="h-4 w-4" />
                          )}
                          {c.rubric.overallPassed ? 'Milestone passed' : 'Needs another pass'}
                        </span>
                        <span className="font-mono text-[12px] font-semibold text-[#524D45]">
                          {c.rubric.scorePercent}%
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {c.rubric.criteria.map((cr) => (
                          <span
                            key={cr.key}
                            className={cn(
                              'rounded-full border px-2.5 py-0.5 text-[11px] font-medium',
                              cr.passed
                                ? 'border-[#BBD6C6] bg-[#E6F1EB] text-[#1E4D3B]'
                                : 'border-[#E8BFAE] bg-[#FBEDE7] text-[#8E351A]'
                            )}
                          >
                            {cr.passed ? 'Pass' : 'Fix'}: {cr.label}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <p className="mt-1.5 whitespace-pre-wrap text-[13.5px] leading-[1.65] text-[#35322D]">
                    {c.body}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Composer */}
      <div className="border-t border-[#E4DDD0] bg-white p-4 sm:p-5">
        {assessment && (
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setComposerMode('submission')}
              className={cn(
                'rounded-full px-3.5 py-1 text-[12px] font-semibold cursor-pointer transition-colors',
                composerMode === 'submission'
                  ? 'bg-[#181614] text-[#FAF8F4]'
                  : 'bg-[#F7F4ED] text-[#524D45] hover:text-[#181614]'
              )}
            >
              Submit attempt
            </button>
            <button
              type="button"
              onClick={() => setComposerMode('question')}
              className={cn(
                'rounded-full px-3.5 py-1 text-[12px] font-semibold cursor-pointer transition-colors',
                composerMode === 'question'
                  ? 'bg-[#181614] text-[#F7F4ED]'
                  : 'bg-[#F7F4ED] text-[#524D45] hover:text-[#181614]'
              )}
            >
              Ask a doubt
            </button>

            {composerMode === 'submission' && assessment.acceptedInputs.includes('code') && (
              <button
                type="button"
                onClick={() => setInputMode((m) => (m === 'code' ? 'text' : 'code'))}
                className={cn(
                  'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium sm:ml-auto cursor-pointer',
                  inputMode === 'code'
                    ? 'border-[#1E4D3B] bg-[#E6F1EB] text-[#1E4D3B]'
                    : 'border-[#D8D0C0] text-[#524D45]'
                )}
              >
                <Code2 className="h-3 w-3" />
                Code mode
              </button>
            )}
          </div>
        )}

        <textarea
          value={composerText}
          onChange={(e) => setComposerText(e.target.value)}
          rows={inputMode === 'code' ? 5 : 3}
          placeholder={
            composerMode === 'submission'
              ? 'Paste your real draft, outreach reply, or code here (no copy-pasting the example)...'
              : 'Ask any doubt about this lesson or manual step...'
          }
          className={cn(
            'w-full resize-y rounded-xl border border-[#DDD5C5] bg-[#F7F4ED] p-3 text-[13.5px] leading-relaxed text-[#181614] placeholder:text-[#8E8679] outline-none focus:border-[#1E4D3B]/60',
            inputMode === 'code' && 'font-mono text-[12.5px]'
          )}
        />

        <div className="mt-2.5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <VoiceRecorderButton
            languageKey={langStyle}
            size="sm"
            label="Voice reply"
            onTranscript={(t) => {
              setComposerText((prev) => (prev.trim() ? `${prev.trim()} ${t}` : t));
              setInputMode('audio_transcript');
            }}
            onError={(msg) => setError(msg)}
            disabled={submitting}
          />

          <button
            type="button"
            disabled={submitting || composerText.trim().length < 2}
            onClick={() => void handlePost()}
            className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-[#181614] px-5 text-[13px] font-semibold text-[#FAF8F4] hover:bg-[#2E2B27] disabled:opacity-50 sm:h-9 sm:w-auto cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <Send className="h-3.5 w-3.5" />
                {composerMode === 'submission' ? 'Submit for review' : 'Post doubt'}
              </>
            )}
          </button>
        </div>

        {error && (
          <p className="mt-2.5 rounded-lg border border-[#E8BFAE] bg-[#FBEDE7] px-3 py-2 text-[12px] text-[#8E351A]">
            {error}
          </p>
        )}
      </div>
    </section>
  );
}
