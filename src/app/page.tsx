import { Check, Minus } from 'lucide-react';
import { BottomGoalBridge, GoalHomeClient } from '@/components/GoalHomeClient';
import { InteractivePreview } from '@/components/InteractivePreview';
import { BentoShowcase, ModernLanesMarquee } from '@/components/LandingShowcase';
import { AnimatedContent } from '@/components/ui/motion-primitives';

const STEPS = [
  {
    num: '01',
    title: 'State your freedom & income goal',
    detail: 'Type or speak in English, Hinglish, Tenglish, or your mother tongue.',
  },
  {
    num: '02',
    title: 'Commit to one realistic path',
    detail: 'Compare up to 10 modern options, lock one to master, and keep the rest saved in history.',
  },
  {
    num: '03',
    title: 'Follow your practical roadmap',
    detail: 'Concrete manual walkthroughs, real scripts, and 5, 10, or 15 min audio episodes saved in your library.',
  },
  {
    num: '04',
    title: 'Ship real proof on key milestones',
    detail: 'Skip busywork. Practice the hard moves inside a live feedback and Q&A thread.',
  },
];

const COMPARE_ROWS = [
  {
    topic: 'Starting point',
    old: 'Random hype playlists with no income clarity',
    ours: 'Your exact freedom, location, and rupee goal',
  },
  {
    topic: 'Focus',
    old: 'Jumps across ten half-finished courses',
    ours: 'Commits you to one locked path from start to proof',
  },
  {
    topic: 'Skill depth',
    old: 'Passive reading that falls apart on real calls',
    ours: 'Manual walkthroughs + 5 to 15 min audio episodes',
  },
  {
    topic: 'Feedback',
    old: 'Flattering quiz points on trivial questions',
    ours: 'Direct milestone critique and real benchmarks',
  },
];

export default async function HomePage() {
  // Let both guests and signed-in users open the landing page when they click the logo.
  return (
    <div className="bg-[#F7F4ED] text-[#181614]">
      {/* BAND 1: Spacious Editorial Hero + Guest Path Explorer */}
      <GoalHomeClient />

      {/* BAND 2: Infinite Modern Skill Lanes Strip */}
      <ModernLanesMarquee />

      {/* BAND 3: Four-Step Journey */}
      <section id="how-it-works" className="border-b border-[#E4DDD0] bg-[#FFFFFF] py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#181614] sm:text-[2.15rem] sm:leading-[1.16]">
              From vague frustration to one focused skill roadmap
            </h2>
            <p className="mt-2.5 text-[15px] leading-relaxed text-[#524D45]">
              Designed to help you build self-reliance manually — useful whether you work independently or stand out in high-trust roles.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, i) => (
              <AnimatedContent
                key={step.num}
                delay={i * 0.05}
                className="rounded-2xl border border-[#E4DDD0] bg-[#F7F4ED] p-6 transition-colors hover:bg-[#EFEAE0]/70"
              >
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#181614] font-mono text-[11px] font-semibold text-[#E5B24C]">
                  {step.num}
                </span>
                <h3 className="mt-5 font-display text-[16px] font-bold leading-snug text-[#181614]">
                  {step.title}
                </h3>
                <p className="mt-2 text-[13.5px] leading-relaxed text-[#524D45]">
                  {step.detail}
                </p>
              </AnimatedContent>
            ))}
          </div>
        </div>
      </section>

      {/* BAND 4: Bento Feature Highlights */}
      <section className="border-b border-[#E4DDD0] bg-[#F7F4ED] py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-10 max-w-2xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#181614] sm:text-[2.15rem] sm:leading-[1.16]">
              Built for real practice, not endless course hoarding
            </h2>
          </div>
          <BentoShowcase />
        </div>
      </section>

      {/* BAND 5: Interactive Preview */}
      <section id="preview" className="border-b border-[#E4DDD0] bg-[#EFEAE0]/55 py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-10 max-w-2xl">
            <h2 className="font-display text-2xl font-bold tracking-tight text-[#181614] sm:text-[2.15rem] sm:leading-[1.16]">
              See the exact workspace before you sign up
            </h2>
            <p className="mt-2.5 text-[15px] leading-relaxed text-[#524D45]">
              Preview how one committed path turns into a hands-on roadmap, natural audio episodes, and honest milestone reviews.
            </p>
          </div>
          <InteractivePreview />
        </div>
      </section>

      {/* BAND 6: Comparison */}
      <section id="why" className="border-b border-[#E4DDD0] bg-[#FFFFFF] py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <h2 className="text-center font-display text-2xl font-bold tracking-tight text-[#181614] sm:text-[2.15rem] sm:leading-[1.16]">
            Why doing the real work beats watching another tutorial
          </h2>

          <div className="mt-10 overflow-hidden rounded-2xl border border-[#E4DDD0] bg-[#F7F4ED]">
            <div className="hidden grid-cols-[150px_1fr_1fr] border-b border-[#E4DDD0] bg-[#EFEAE0] text-[12px] font-semibold md:grid">
              <div className="px-5 py-3.5 text-[#787166]">What matters</div>
              <div className="border-l border-[#E4DDD0] px-5 py-3.5 text-[#524D45]">
                Typical course apps
              </div>
              <div className="border-l border-[#E4DDD0] px-5 py-3.5 text-[#8A5A0A]">
                SelfBuilt
              </div>
            </div>

            <div className="divide-y divide-[#E4DDD0]">
              {COMPARE_ROWS.map((row) => (
                <div
                  key={row.topic}
                  className="grid grid-cols-1 md:grid-cols-[150px_1fr_1fr]"
                >
                  <div className="px-5 pb-1 pt-4 text-[12.5px] font-semibold text-[#181614] md:py-5">
                    {row.topic}
                  </div>
                  <div className="flex items-start gap-2.5 px-5 py-2 text-[14px] text-[#524D45] md:border-l md:border-[#E4DDD0] md:py-5">
                    <Minus className="mt-1 h-3.5 w-3.5 shrink-0 text-[#9B9284]" />
                    <span>{row.old}</span>
                  </div>
                  <div className="flex items-start gap-2.5 px-5 pb-4 pt-1 text-[14px] font-medium text-[#181614] md:border-l md:border-[#E4DDD0] md:py-5">
                    <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-[#1E4D3B]" />
                    <span>{row.ours}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* BAND 7: Clean CTA Bridge */}
      <section className="paper-hero-bg py-20">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <h2 className="font-display text-3xl font-extrabold tracking-tight text-[#181614] sm:text-4xl">
            Stop waiting to feel ready. Pick one craft and start.
          </h2>
          <p className="mx-auto mt-3.5 max-w-xl text-[15.5px] leading-relaxed text-[#524D45]">
            Explore freely without an account. Sign in only when you want to lock your path and save your roadmap, audio scripts, and notes.
          </p>
          <BottomGoalBridge />
        </div>
      </section>

      <footer className="border-t border-[#E4DDD0] bg-[#EFEAE0]/50 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-3 px-4 text-[12.5px] text-[#787166] sm:flex-row sm:items-center sm:px-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-semibold text-[#181614]">SelfBuilt</span>
            <span>·</span>
            <span>Built for the Sarvam AI Year-End Hackathon</span>
          </div>
          <span>Powered by Sarvam AI</span>
        </div>
      </footer>
    </div>
  );
}
