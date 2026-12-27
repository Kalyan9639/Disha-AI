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
      <section id="how-it-works" className="border-b border-[#E4DDD0] bg-[#FFFFFF] py-14 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-[1.6rem] font-bold leading-[1.18] tracking-tight text-[#181614] sm:text-[2.15rem] sm:leading-[1.16]">
              From vague frustration to one focused skill roadmap
            </h2>
            <p className="mt-2.5 text-[14.5px] leading-relaxed text-[#524D45] sm:text-[15px]">
              Designed to help you build self-reliance manually — useful whether you work independently or stand out in high-trust roles.
            </p>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-3 sm:mt-10 sm:gap-4 md:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, i) => (
              <AnimatedContent
                key={step.num}
                delay={i * 0.05}
                className="flex items-start gap-3.5 rounded-2xl border border-[#E4DDD0] bg-[#F7F4ED] p-4 transition-colors hover:bg-[#EFEAE0]/70 sm:block sm:p-6"
              >
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#181614] font-mono text-[11px] font-semibold text-[#E5B24C]">
                  {step.num}
                </span>
                <div className="min-w-0 sm:mt-5">
                  <h3 className="font-display text-[15.5px] font-bold leading-snug text-[#181614] sm:text-[16px]">
                    {step.title}
                  </h3>
                  <p className="mt-1 text-[13px] leading-relaxed text-[#524D45] sm:mt-2 sm:text-[13.5px]">
                    {step.detail}
                  </p>
                </div>
              </AnimatedContent>
            ))}
          </div>
        </div>
      </section>

      {/* BAND 4: Bento Feature Highlights */}
      <section className="border-b border-[#E4DDD0] bg-[#F7F4ED] py-14 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-7 max-w-2xl sm:mb-10">
            <h2 className="font-display text-[1.6rem] font-bold leading-[1.18] tracking-tight text-[#181614] sm:text-[2.15rem] sm:leading-[1.16]">
              Built for real practice, not endless course hoarding
            </h2>
          </div>
          <BentoShowcase />
        </div>
      </section>

      {/* BAND 5: Interactive Preview */}
      <section id="preview" className="border-b border-[#E4DDD0] bg-[#EFEAE0]/55 py-14 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-7 max-w-2xl sm:mb-10">
            <h2 className="font-display text-[1.6rem] font-bold leading-[1.18] tracking-tight text-[#181614] sm:text-[2.15rem] sm:leading-[1.16]">
              See the exact workspace before you sign up
            </h2>
            <p className="mt-2.5 text-[14.5px] leading-relaxed text-[#524D45] sm:text-[15px]">
              Preview how one committed path turns into a hands-on roadmap, natural audio episodes, and honest milestone reviews.
            </p>
          </div>
          <InteractivePreview />
        </div>
      </section>

      {/* BAND 6: Comparison */}
      <section id="why" className="border-b border-[#E4DDD0] bg-[#FFFFFF] py-14 sm:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <h2 className="text-center font-display text-[1.6rem] font-bold leading-[1.18] tracking-tight text-[#181614] sm:text-[2.15rem] sm:leading-[1.16]">
            Why doing the real work beats watching another tutorial
          </h2>

          <div className="mt-8 overflow-hidden rounded-2xl border border-[#E4DDD0] bg-[#F7F4ED] sm:mt-10">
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
                  className="grid grid-cols-1 p-4 md:grid-cols-[150px_1fr_1fr] md:p-0"
                >
                  <div className="pb-2.5 text-[13px] font-bold text-[#181614] md:px-5 md:py-5 md:text-[12.5px] md:font-semibold">
                    {row.topic}
                  </div>
                  <div className="flex flex-col gap-1 rounded-xl bg-white/70 px-3.5 py-2.5 text-[13.5px] text-[#524D45] md:flex-row md:items-start md:gap-2.5 md:rounded-none md:border-l md:border-[#E4DDD0] md:bg-transparent md:px-5 md:py-5 md:text-[14px]">
                    <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[#8C8375] md:hidden">
                      Typical course apps
                    </span>
                    <div className="flex items-start gap-2">
                      <Minus className="mt-1 h-3.5 w-3.5 shrink-0 text-[#9B9284]" />
                      <span>{row.old}</span>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-col gap-1 rounded-xl border border-[#CBE0D4] bg-[#E6F1EB]/75 px-3.5 py-2.5 text-[13.5px] font-medium text-[#181614] md:mt-0 md:flex-row md:items-start md:gap-2.5 md:rounded-none md:border-0 md:border-l md:border-[#E4DDD0] md:bg-transparent md:px-5 md:py-5 md:text-[14px]">
                    <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#1E4D3B] md:hidden">
                      SelfBuilt
                    </span>
                    <div className="flex items-start gap-2">
                      <Check className="mt-1 h-3.5 w-3.5 shrink-0 text-[#1E4D3B]" />
                      <span>{row.ours}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* BAND 7: Clean CTA Bridge */}
      <section className="paper-hero-bg py-14 sm:py-20">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <h2 className="font-display text-[1.85rem] font-extrabold leading-[1.12] tracking-tight text-[#181614] sm:text-4xl">
            Stop waiting to feel ready. Pick one craft and start.
          </h2>
          <p className="mx-auto mt-3.5 max-w-xl text-[14.5px] leading-relaxed text-[#524D45] sm:text-[15.5px]">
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
