import { SignUp } from '@clerk/nextjs';
import { isClerkConfigured } from '@/lib/auth';

export default function SignUpPage() {
  return (
    <div className="paper-hero-bg flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-14">
      <div className="grid w-full max-w-4xl grid-cols-1 items-center gap-10 lg:grid-cols-[1fr_auto]">
        <div className="max-w-md">
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#181614] sm:text-4xl">
            Start one focused journey today.
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[#524D45]">
            Save your chosen path, follow a hands-on practical roadmap, listen to audio episodes in your language, and build real proof.
          </p>
        </div>

        <div className="flex justify-center">
          {isClerkConfigured() ? (
            <SignUp
              routing="path"
              path="/sign-up"
              signInUrl="/sign-in"
              fallbackRedirectUrl="/dashboard"
            />
          ) : (
            <div className="editorial-card max-w-sm rounded-2xl p-6 text-[13.5px] text-[#524D45]">
              Sign-up is temporarily unavailable right now.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
