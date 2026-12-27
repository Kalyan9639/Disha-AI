import { SignIn } from '@clerk/nextjs';
import { isClerkConfigured } from '@/lib/auth';

export default function SignInPage() {
  return (
    <div className="paper-hero-bg flex min-h-[calc(100vh-3.5rem)] items-center justify-center px-4 py-8 sm:min-h-[calc(100vh-4rem)] sm:py-14">
      <div className="grid w-full max-w-4xl grid-cols-1 items-center gap-6 sm:gap-10 lg:grid-cols-[1fr_auto]">
        <div className="mx-auto max-w-md text-center lg:mx-0 lg:text-left">
          <h1 className="font-display text-[1.75rem] font-extrabold leading-[1.12] tracking-tight text-[#181614] sm:text-4xl">
            Welcome back to your workspace.
          </h1>
          <p className="mt-2.5 text-[14px] leading-relaxed text-[#524D45] sm:mt-3 sm:text-[15px]">
            Sign in to lock your chosen path, unlock your practical roadmap, listen to 5–15 min audio episodes, and save every milestone thread.
          </p>
        </div>

        <div className="flex w-full justify-center overflow-x-clip">
          {isClerkConfigured() ? (
            <SignIn
              routing="path"
              path="/sign-in"
              signUpUrl="/sign-up"
              fallbackRedirectUrl="/dashboard"
            />
          ) : (
            <div className="editorial-card max-w-sm rounded-2xl p-6 text-[13.5px] text-[#524D45]">
              Sign-in is temporarily unavailable right now.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
